import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

export default async function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const game = getPlayableGame((await params).id);
  if (!game) notFound();

  return (
    <main className="page">
      <Player game={game} />
    </main>
  );
}
