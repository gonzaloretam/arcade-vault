import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Player from "@/components/Player";
import { isPlayable } from "@/games/registry";
import { GAMES, getGame, type Game } from "@/lib/games";

/** Los juegos sin motor (PRÓXIMAMENTE) no tienen página de juego. */
function getPlayableGame(id: string): Game | undefined {
  const game = getGame(id);
  return game && isPlayable(game.id) ? game : undefined;
}

export function generateStaticParams() {
  return GAMES.filter((g) => isPlayable(g.id)).map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const game = getPlayableGame((await params).id);
  return {
    title: game ? `Jugando ${game.title} · ARCADE VAULT` : "ARCADE VAULT",
  };
}

/** Misma estructura que el reproductor, para que no salte al cargar. */
function PlayerFallback() {
  return (
    <div className="player">
      <div className="hud" style={{ visibility: "hidden" }}>
        <span className="btn">PAUSA</span>
      </div>
      <div className="crt-bezel">
        <div className="crt-screen">
          <div className="crt-placeholder" role="status">
            <p>CARGANDO…</p>
          </div>
        </div>
      </div>
    </div>
  );
}

async function PlayableGame({
  params,
}: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const game = getPlayableGame((await params).id);
  if (!game) notFound();
  return <Player game={game} />;
}

/** `params` se lee dentro de Suspense: la página se comparte entre todos los juegos. */
export default function PlayPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  return (
    <main className="page">
      <Suspense fallback={<PlayerFallback />}>
        <PlayableGame params={params} />
      </Suspense>
    </main>
  );
}
