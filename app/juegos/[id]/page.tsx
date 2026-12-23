import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import Leaderboard from "@/components/Leaderboard";
import GamePreview from "@/components/previews/GamePreview";
import { isPlayable } from "@/games/registry";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]">): Promise<Metadata> {
  const game = getGame((await params).id);
  return { title: game ? `${game.title} · ARCADE VAULT` : "ARCADE VAULT" };
}

/** `params` se lee dentro de Suspense: la página se comparte entre todos los juegos. */
export default function GameDetailPage({ params }: PageProps<"/juegos/[id]">) {
  return (
    <main className="page">
      <Suspense
        fallback={
          <div className="detail">
            <div className="loader" role="status" aria-label="Cargando juego" />
          </div>
        }
      >
        <GameDetail params={params} />
      </Suspense>
    </main>
  );
}

async function GameDetail({
  params,
}: Pick<PageProps<"/juegos/[id]">, "params">) {
  const game = getGame((await params).id);
  if (!game) notFound();
  const playable = isPlayable(game.id);

  return (
    <div className="detail" style={{ "--c": game.color } as CSSProperties}>
      <div>
        <h1>{game.title}</h1>
        <p style={{ fontSize: 18, maxWidth: "60ch" }}>{game.long}</p>
        <div className="tag-row">
          <span className="tag">{game.category}</span>
          {!playable && <span className="tag soon">PRÓXIMAMENTE</span>}
        </div>
        <div className="btn-row">
          {playable && (
            <Link
              className="btn btn-y btn-pulse"
              href={`/juegos/${game.id}/jugar`}
            >
              JUGAR AHORA
            </Link>
          )}
          <Link className="btn btn-m" href="/games">
            VOLVER AL VAULT
          </Link>
        </div>
      </div>
      {playable ? (
        <aside className="pnl">
          <h2>MEJORES PUNTUACIONES</h2>
          <Leaderboard gameId={game.id} variant="compact" />
        </aside>
      ) : (
        <aside>
          <GamePreview game={game} />
        </aside>
      )}
    </div>
  );
}
