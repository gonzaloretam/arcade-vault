-- Leaderboard global: juegos jugables, perfiles públicos y puntuaciones (SPEC 06).

-- ---------- Tablas ----------

create table public.games (
  id text primary key,
  title text not null,
  max_score integer not null check (max_score > 0)
);
comment on table public.games is
  'Juegos jugables. id = GameId de lib/games.ts; el catálogo visual vive en el código.';

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 12)
);
comment on table public.profiles is
  'Nombre público de cada usuario. Lo mantiene public.sync_profile(); puede repetirse.';

create table public.scores (
  id bigint generated always as identity primary key,
  game_id text not null references public.games (id),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  score integer not null check (score > 0),
  created_at timestamptz not null default now()
);

create index scores_ranking_idx
  on public.scores (game_id, user_id, score desc, created_at);
create index scores_user_id_idx on public.scores (user_id);
create index scores_created_at_idx on public.scores (created_at desc);

-- ---------- Vistas ----------

-- Mejor marca de cada jugador en cada juego. Empate: primero la más antigua.
create view public.leaderboard with (security_invoker = true) as
select
  best.game_id,
  best.user_id,
  p.name,
  best.score,
  best.created_at,
  row_number() over (
    partition by best.game_id
    order by best.score desc, best.created_at, best.user_id
  ) as rank
from (
  select distinct on (s.game_id, s.user_id)
    s.game_id, s.user_id, s.score, s.created_at
  from public.scores s
  order by s.game_id, s.user_id, s.score desc, s.created_at
) best
join public.profiles p on p.id = best.user_id;

-- Suma de las mejores marcas de cada jugador en todos los juegos.
create view public.top_players with (security_invoker = true) as
select l.user_id, l.name, sum(l.score) as total
from public.leaderboard l
group by l.user_id, l.name;

-- ---------- Permisos ----------

revoke all on
  public.games, public.profiles, public.scores,
  public.leaderboard, public.top_players
  from anon, authenticated;
revoke all on sequence public.scores_id_seq from anon, authenticated;

grant select on
  public.games, public.profiles, public.scores,
  public.leaderboard, public.top_players
  to anon, authenticated;
-- user_id y created_at los pone la base: el cliente no puede enviarlos.
grant insert (game_id, score) on public.scores to authenticated;

-- ---------- RLS ----------

alter table public.games enable row level security;
alter table public.profiles enable row level security;
alter table public.scores enable row level security;

create policy "Lectura pública" on public.games
  for select to anon, authenticated using (true);
create policy "Lectura pública" on public.profiles
  for select to anon, authenticated using (true);
create policy "Lectura pública" on public.scores
  for select to anon, authenticated using (true);

create policy "Cada jugador guarda sus marcas" on public.scores
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.games g
      where g.id = game_id and score <= g.max_score
    )
  );

-- ---------- Perfiles ----------

-- Misma regla que getDisplayName en lib/auth.ts: si cambia una, cambiar la otra.
create function public.display_name(metadata jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    (
      select left(upper(t.value), 12)
      from unnest(array['username', 'user_name', 'full_name', 'name'])
        with ordinality as k (key, position)
      cross join lateral (
        select regexp_replace(
          metadata ->> k.key,
          '^[\s\u00a0\ufeff]+|[\s\u00a0\ufeff]+$', '', 'g'
        )
      ) as t (value)
      where jsonb_typeof(metadata -> k.key) = 'string' and t.value <> ''
      order by k.position
      limit 1
    ),
    'JUGADOR'
  );
$$;

create function public.sync_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, public.display_name(new.raw_user_meta_data))
  on conflict (id) do update set name = excluded.name;
  return new;
end;
$$;

revoke execute on function public.display_name(jsonb)
  from public, anon, authenticated;
revoke execute on function public.sync_profile()
  from public, anon, authenticated;

create trigger sync_profile
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function public.sync_profile();

-- ---------- Datos iniciales ----------

insert into public.games (id, title, max_score)
values ('asteroids', 'Asteroids', 1000000);

insert into public.profiles (id, name)
select u.id, public.display_name(u.raw_user_meta_data)
from auth.users u;
