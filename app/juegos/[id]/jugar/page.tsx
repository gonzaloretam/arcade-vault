import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Player from "@/components/Player";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const game = getGame((await params).id);
  return {
    title: game ? `Jugando ${game.title} · ARCADE VAULT` : "ARCADE VAULT",
  };
}

export default async function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const game = getGame((await params).id);
  if (!game) notFound();

  return (
    <main className="page">
      <Player game={game} />
    </main>
  );
}
