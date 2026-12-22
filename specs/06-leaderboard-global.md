# SPEC 06 — Leaderboard global y tabla de juegos

> **Estado:** Implemented
> **Depende de:** SPEC 01, SPEC 02, SPEC 04, SPEC 05
> **Fecha:** 2026-12-22
> **Objetivo:** Reemplazar el ranking ficticio por un leaderboard global en Supabase, respaldado por una tabla de juegos que solo contiene los juegos jugables.

## Por qué existe esta spec

Hoy el ranking mezcla puntuaciones inventadas con marcas de localStorage: nadie compite contra nadie. Ya existen usuarios reales (SPEC 04) y un juego real (SPEC 05), así que las puntuaciones pueden ser compartidas. De los 6 juegos del catálogo solo Asteroids se puede jugar; los otros 5 pasan a mostrarse como PRÓXIMAMENTE.

## Alcance

**Dentro:**

- Primera migración SQL, versionada en `supabase/migrations/`: tablas `games`, `profiles` y `scores`, vistas de ranking, RLS y permisos.
- Tabla `games` con una sola fila: Asteroids.
- Perfil creado automáticamente al registrarse, y también para las cuentas existentes.
- Tipos de TypeScript generados desde la base.
- GUARDAR PUNTUACIÓN envía a Supabase con sesión iniciada, con estados de envío, éxito y error.
- Top 10 real por juego, con una fila por jugador, en el detalle y en el Salón de la Fama.
- Mejor marca y puesto del jugador con sesión en el Salón de la Fama.
- Mejor marca local del invitado en el Salón de la Fama.
- Mejor puntuación real en las tarjetas de `/games`.
- Portada con datos reales: últimas puntuaciones, top jugadores y total de partidas.
- Estados de carga, vacío y error en cada bloque con datos remotos.
- Snake, Arkanoid, Tetris, Pac-Man y Space Invaders como PRÓXIMAMENTE, con una animación propia en su página de detalle.
- Eliminación de las puntuaciones ficticias y de SIMULAR PARTIDA.

**Fuera de alcance (para futuras specs):**

- Verificación de partidas en el servidor y límite de envíos.
- Actualización en vivo con Realtime.
- Migrar las marcas locales a la cuenta.
- Guardado automático al terminar la partida.
- Nombre único, edición de perfil y página de perfil.
- Catálogo (textos, iconos, colores) leído desde la base.
- Rankings por día o semana, y paginación más allá del top 10.
- Hacer jugables los otros 5 juegos.
- Animaciones en las tarjetas del catálogo.
- Tests automatizados.

## Modelo de datos

### Tablas

`games`: referencia de los juegos jugables.

| Columna     | Tipo      | Reglas                                             |
| ----------- | --------- | -------------------------------------------------- |
| `id`        | `text`    | Clave primaria; igual a `GameId` de `lib/games.ts` |
| `title`     | `text`    | No nulo                                            |
| `max_score` | `integer` | No nulo, mayor que 0                               |

Única fila: `('asteroids', 'Asteroids', 1000000)`.

`profiles`: nombre público de cada usuario.

| Columna | Tipo   | Reglas                                                        |
| ------- | ------ | ------------------------------------------------------------- |
| `id`    | `uuid` | Clave primaria; FK a `auth.users(id)` con `on delete cascade` |
| `name`  | `text` | No nulo, de 1 a 12 caracteres; puede repetirse                |

`scores`: una fila por puntuación guardada.

| Columna      | Tipo          | Reglas                                                                     |
| ------------ | ------------- | -------------------------------------------------------------------------- |
| `id`         | `bigint`      | Clave primaria, `generated always as identity`                             |
| `game_id`    | `text`        | No nulo; FK a `games(id)`                                                  |
| `user_id`    | `uuid`        | No nulo; `default auth.uid()`; FK a `profiles(id)` con `on delete cascade` |
| `score`      | `integer`     | No nulo, mayor que 0                                                       |
| `created_at` | `timestamptz` | No nulo; `default now()`                                                   |

Índices en `scores`: `(game_id, user_id, score desc, created_at)`, `(user_id)` y `(created_at desc)`.

### Vistas

Ambas con `security_invoker = true`, para que respeten RLS.

- `leaderboard`: `game_id`, `user_id`, `name`, `score`, `created_at`, `rank`. Contiene la mejor marca de cada jugador en cada juego. `rank` se calcula por juego con `row_number()`: mayor `score`, luego la marca más antigua y por último `user_id`.
- `top_players`: `user_id`, `name`, `total`. Suma de las mejores marcas de cada jugador en todos los juegos.

### Permisos

RLS activo en las tres tablas. Los `grant` son explícitos: primero se revoca todo a `anon` y `authenticated`, y después se concede solo esto:

| Objeto                       | `anon`   | `authenticated`                                           |
| ---------------------------- | -------- | --------------------------------------------------------- |
| `games`, `profiles`          | `select` | `select`                                                  |
| `scores`                     | `select` | `select` e `insert` solo en las columnas `game_id, score` |
| `leaderboard`, `top_players` | `select` | `select`                                                  |

Al insertar, la política de `scores` exige:

```sql
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.games g
    where g.id = game_id and score <= g.max_score
  )
)
```

Nadie puede modificar ni borrar puntuaciones desde la app. El cliente no envía `user_id` ni `created_at`.

### Creación de perfiles

Función `public.sync_profile()`, `security definer` con `search_path = ''` y sin permiso de ejecución para `public`, `anon` ni `authenticated`. La dispara un trigger en `auth.users`, `after insert or update of raw_user_meta_data`, e inserta o actualiza el perfil.

Calcula el nombre igual que `getDisplayName`: primer valor no vacío entre `username`, `user_name`, `full_name` y `name`; sin espacios en los extremos, en mayúsculas y con 12 caracteres como máximo; `"JUGADOR"` si no hay ninguno. La migración crea con la misma regla los perfiles de las cuentas existentes.

### TypeScript

```ts
// lib/supabase/database.types.ts — generado, no se edita a mano
export type Database = {/* … */};

// lib/auth.ts — se agrega id
export type User = { id: string; name: string };

// games/registry.ts
export function isPlayable(id: GameId): boolean; // tiene entrada en GAME_LOADERS

// lib/scores.ts — consultas desde el navegador; lanzan un error si fallan
export type RankedScore = {
  userId: string;
  name: string;
  score: number;
  date: string; // YYYY-MM-DD
  rank: number;
};
export type RecentScore = {
  id: number;
  gameId: string;
  name: string;
  score: number;
  date: string;
};
export type PlayerTotal = { userId: string; name: string; total: number };

export function submitScore(gameId: GameId, score: number): Promise<void>;
export function fetchLeaderboard(gameId: GameId): Promise<RankedScore[]>; // top 10
export function fetchMyBest(
  gameId: GameId,
  userId: string,
): Promise<RankedScore | null>;
export function fetchHighScores(): Promise<Map<string, number>>; // rank = 1 de cada juego
export function fetchRecentScores(limit: number): Promise<RecentScore[]>;
export function fetchTopPlayers(limit: number): Promise<PlayerTotal[]>;
export function fetchTotalPlays(): Promise<number>;

// lib/use-remote.ts — carga al mostrarse la página y permite reintentar
export type Remote<T> =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; data: T };
```

Las consultas tienen un tope de 10 s. Sin configuración de Supabase fallan de inmediato, igual que sin red.

### localStorage

La clave `av:v1:scores:<gameId>` y su formato no cambian. Solo escriben en ella los invitados. La mejor marca del invitado considera únicamente las entradas con `guest: true`. Las demás se conservan, pero dejan de mostrarse.

### Textos

| Caso                                     | Texto                                                    |
| ---------------------------------------- | -------------------------------------------------------- |
| Ranking o portada sin puntuaciones       | "AÚN NO HAY MARCAS. ¡SÉ EL PRIMERO!"                     |
| Error de lectura                         | "NO PUDIMOS CARGAR LAS PUNTUACIONES." y botón REINTENTAR |
| Modal, enviando                          | Botón "GUARDANDO…", deshabilitado                        |
| Modal, guardado                          | "PUNTUACIÓN GUARDADA" (efecto actual)                    |
| Modal, error                             | "NO PUDIMOS GUARDAR TU PUNTUACIÓN." y botón REINTENTAR   |
| Con sesión y con marca                   | "TU MEJOR MARCA: 3.200 · PUESTO #27"                     |
| Con sesión y sin marca                   | "AÚN NO TIENES MARCA EN ESTE JUEGO."                     |
| Invitado con marca local                 | "TU MEJOR MARCA EN ESTE NAVEGADOR: 3.200"                |
| Invitado sin marca local                 | "INICIA SESIÓN PARA COMPETIR EN EL RANKING"              |
| Tarjeta sin marcas, cargando o con error | "—" en lugar de la puntuación                            |
| Total de partidas, cargando o con error  | "—" en lugar del número                                  |

## Plan de implementación

1. Leer en `node_modules/next/dist/docs/app/guides/`: `client-side-data-fetching/`, `preserving-ui-state.md` y `single-page-applications.md`. Contrastar con la documentación de Supabase sobre RLS, permisos de la Data API y triggers en `auth.users`.
2. Escribir la migración con tablas, índices, vistas, RLS, permisos, función, trigger, fila de Asteroids y perfiles existentes. Aplicarla con el MCP de Supabase y guardar el mismo SQL en `supabase/migrations/<versión>_leaderboard.sql`, con la versión que registre la base. Revisar los avisos de seguridad y rendimiento (`get_advisors`).
3. Generar `lib/supabase/database.types.ts` y tipar con `Database` los clientes de `lib/supabase/client.ts` y `lib/supabase/server.ts`.
4. Agregar `id` a `User` y adaptar `lib/use-user.ts` para que notifique si cambia el `id` o el nombre.
5. Crear `lib/scores.ts` y `lib/use-remote.ts`. El hook consulta en un efecto, así que Next lo repite al volver a mostrar la página; mientras tanto conserva los datos anteriores.
6. Convertir los 5 juegos sin motor en PRÓXIMAMENTE:
   - `games/registry.ts`: agregar `isPlayable`.
   - `app/juegos/[id]/jugar/page.tsx`: generar solo los jugables y llamar a `notFound()` en los demás.
   - `components/Player.tsx`: eliminar `SimulatedPlayer`.
   - `app/juegos/[id]/page.tsx`: sin JUGAR AHORA ni ranking; en su lugar, la etiqueta PRÓXIMAMENTE.
   - `GameCard` y `GamesRail`: etiqueta PRÓXIMAMENTE; la tarjeta no muestra JUGAR ni puntuación y sigue enlazando al detalle.
   - `HallOfFame`: pestañas solo de juegos jugables. Un `?juego=` ausente, desconocido o no jugable muestra el primero jugable.
   - `app/page.tsx`: el título "JUEGOS DISPONIBLES AHORA" pasa a "JUEGOS DEL VAULT".
7. Crear `components/previews/`, con una escena SVG por juego y `GamePreview.tsx`, que elige la escena por `id` y la muestra en un marco CRT. Diseñar con `/frontend-design`. Se ubica en el panel del detalle que en Asteroids ocupa el ranking:
   - Snake: la serpiente recorre la cuadrícula y come una manzana.
   - Arkanoid: la pelota rebota en la paleta y rompe ladrillos.
   - Tetris: caen piezas y se completa una línea.
   - Pac-Man: come puntos por un pasillo con un fantasma detrás.
   - Space Invaders: la formación avanza y la nave dispara.
   - Bucles de 3 a 8 s en `app/globals.css`, solo con `transform` y `opacity`. Con `prefers-reduced-motion` se ve un cuadro fijo.
8. Conectar guardado y ranking en el mismo paso, para que no convivan dos fuentes:
   - `GameOverModal`: con sesión usa `submitScore`; como invitado, `saveScore` local. Con 0 puntos GUARDAR PUNTUACIÓN está deshabilitado y el foco va a JUGAR DE NUEVO.
   - `Leaderboard`: usa `fetchLeaderboard` y resalta la fila propia por `userId`, no por nombre.
   - `HallOfFame`: mejor marca y puesto con `fetchMyBest`, o la marca local del invitado.
   - `GameLibrary`: una sola llamada a `fetchHighScores`, repartida entre las tarjetas.
9. Conectar la portada: `RecentScores` (7 filas), `TopPlayers` (5 filas) y `HomeStats` (total de filas de `scores`).
10. Limpiar `lib/games.ts` (`SEED_SCORES` y `seed`) y `lib/storage.ts` (rankings y agregados). En `storage.ts` quedan `saveScore` para invitados, `getBest`, `useBest` y `useToday`.
11. Actualizar `README.md`: la migración, cómo regenerar los tipos y el paso nuevo al agregar un juego, que es una migración que lo inserta en `games` con su `max_score`.
12. Pasada final: `npm run lint`, `npm run build` y prueba en el navegador con dos cuentas y como invitado.

## Criterios de aceptación

**Base de datos**

- [ ] `games` tiene exactamente una fila: `asteroids`, con `max_score` 1000000.
- [ ] Cada usuario existente en `auth.users` tiene su fila en `profiles`.
- [ ] Registrar una cuenta con usuario "neo" crea un perfil con nombre "NEO".
- [ ] Borrar un usuario elimina su perfil y sus puntuaciones.
- [ ] Insertar en `scores` sin sesión es rechazado.
- [ ] Insertar enviando `user_id` o `created_at` es rechazado.
- [ ] Insertar 0, un número negativo, 1000001 o un `game_id` "snake" es rechazado; 1000000 es aceptado.
- [ ] Modificar o borrar una puntuación con la clave publicable es rechazado.
- [ ] `get_advisors` no muestra errores de seguridad en los objetos nuevos.
- [ ] El SQL de `supabase/migrations/` coincide con la migración aplicada.

**Guardado**

- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una sola fila en `scores` y muestra "PUNTUACIÓN GUARDADA".
- [ ] Durante el envío el botón dice "GUARDANDO…" y está deshabilitado.
- [ ] Sin red aparece "NO PUDIMOS GUARDAR TU PUNTUACIÓN."; al volver la red, REINTENTAR guarda la marca.
- [ ] Como invitado la marca queda en localStorage y no se crea ninguna fila en `scores`.
- [ ] Con 0 puntos GUARDAR PUNTUACIÓN está deshabilitado.

**Ranking**

- [ ] Una marca guardada en un navegador aparece en otro al abrir `/juegos/asteroids`.
- [ ] Un jugador con 3 marcas ocupa un solo puesto, con la mayor.
- [ ] Con dos marcas iguales queda primero quien la logró antes.
- [ ] Dos cuentas llamadas "NEO" ocupan filas distintas y solo se resalta la propia.
- [ ] Un jugador fuera del top 10 ve su mejor marca y su puesto en el Salón de la Fama.
- [ ] Un invitado con marca local ve "TU MEJOR MARCA EN ESTE NAVEGADOR".
- [ ] Sin puntuaciones aparece "AÚN NO HAY MARCAS. ¡SÉ EL PRIMERO!" en el detalle, el Salón de la Fama y las dos listas de la portada.
- [ ] Tras guardar una marca y volver al detalle, el ranking la incluye sin recargar la página.
- [ ] Sin las variables de Supabase todas las páginas cargan y los rankings muestran "NO PUDIMOS CARGAR LAS PUNTUACIONES." con REINTENTAR.
- [ ] La portada muestra las últimas 7 puntuaciones, los 5 mejores jugadores y el total de filas de `scores`.
- [ ] ZAFIRO, PIXELA y el resto del seed no aparecen en el código de `app/`, `components/` ni `lib/`.

**PRÓXIMAMENTE**

- [ ] `/games` muestra los 6 juegos; 5 con PRÓXIMAMENTE y sin JUGAR.
- [ ] `/juegos/snake` muestra descripción, PRÓXIMAMENTE y animación, sin ranking ni JUGAR AHORA.
- [ ] Cada uno de los 5 juegos tiene una animación distinta que se repite en bucle.
- [ ] Con `prefers-reduced-motion` las animaciones no se mueven y la escena sigue visible.
- [ ] `/juegos/snake/jugar` muestra la página 404.
- [ ] El Salón de la Fama solo tiene la pestaña Asteroids, y `?juego=snake` muestra Asteroids.
- [ ] A ≤760px las animaciones no producen scroll horizontal.

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores, con y sin `.env.local`.
- [ ] No hay errores de hidratación en la consola.

## Decisiones

- **Sí:** tabla `games` solo con juegos jugables. Decisión del usuario; hoy es solo Asteroids.
- **Sí:** el catálogo visual sigue en `lib/games.ts`. Mantiene las páginas estáticas y evita textos duplicados. `games` valida las puntuaciones y fija su máximo.
- **Sí:** los otros 5 juegos como PRÓXIMAMENTE. Sin motor no pueden generar marcas reales.
- **Sí:** una animación SVG por juego en el detalle. Pedida por el usuario; se descartaron la genérica, por poco ilustrativa, y la demo en canvas, por su costo.
- **Sí:** eliminar las puntuaciones ficticias. Un ranking vacío es preferible a competir contra jugadores inventados.
- **Sí:** solo usuarios con sesión en el ranking global. Permite asegurar cada fila con RLS.
- **Sí:** una fila por jugador en el ranking, aunque se guarden todas sus marcas.
- **Sí:** tabla `profiles` con nombre repetible e identidad por `user_id`. El nombre único obliga a resolver choques en registro y OAuth.
- **Sí:** el perfil se sincroniza cuando cambian los metadatos. El navbar y el ranking muestran siempre el mismo nombre.
- **No:** copiar el nombre en cada puntuación. Quedaría desactualizado.
- **Sí:** insertar desde el navegador, protegido con RLS y permisos por columna. Una ruta propia no agregaría seguridad sin verificar partidas.
- **Sí:** máximo de 1.000.000 en Asteroids. Frena valores absurdos sin rechazar partidas legítimas.
- **Sí:** puntuación mínima de 1. Una marca de 0 no aporta al ranking.
- **Sí:** guardar con el botón actual. El jugador decide qué marcas publica.
- **Sí:** consultar al abrir la página. Realtime agrega complejidad y queda para otra spec.
- **Sí:** las marcas locales no se migran. Un navegador compartido asignaría marcas ajenas a la cuenta.
- **Sí:** vistas SQL para el ranking. El navegador recibe 10 filas en lugar de calcular sobre todas.
- **Sí:** "JUEGOS DEL VAULT" en la portada. "DISPONIBLES AHORA" sería falso con 5 juegos en PRÓXIMAMENTE.
- **Sí:** el contador de juegos de la portada sigue en 6. Cuenta el catálogo completo.

## Riesgos

| Riesgo                                                                | Mitigación                                                                                                             |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Un usuario envía una puntuación falsa pero plausible desde la consola | Aceptado en esta spec. RLS impide suplantar a otros y superar el máximo; la verificación va en otra spec.              |
| Un usuario envía miles de filas                                       | Aceptado: solo ocupa un puesto, aunque puede llenar la portada e inflar el total. Se resuelve con el límite de envíos. |
| Un error en el trigger impide registrarse                             | El nombre siempre tiene un valor válido por defecto. Probar registro con email, Google y GitHub tras la migración.     |
| La migración se aplica directo al proyecto remoto                     | La base está vacía y la migración solo agrega objetos. No modifica usuarios.                                           |
| `getDisplayName` y la función SQL se desincronizan                    | Comentario cruzado en ambos lugares.                                                                                   |
| Se registra un juego en el código sin su fila en `games`              | Guardar mostraría error. El paso queda documentado en `README.md`.                                                     |
| Un reintento tras agotar el tiempo de espera duplica la fila          | Aceptado: el ranking usa la mejor marca y no cambia; solo se repite en últimas puntuaciones y en el total.             |
| La sesión vence durante la partida                                    | Si el envío falla, el modal muestra el error y permite reintentar sin perder la marca mientras siga abierto.           |
| Los nombres de usuario pasan a ser públicos en internet               | Solo se expone el nombre visible y el `id`; el email nunca sale de `auth.users`.                                       |

## Qué **no** entra en esta spec

- Verificación de partidas y límite de envíos.
- Realtime.
- Migración de marcas locales y guardado automático.
- Nombre único y edición de perfil.
- Catálogo desde la base.
- Rankings por período y paginación.
- Motores de los otros 5 juegos.
- Animaciones en las tarjetas del catálogo.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
