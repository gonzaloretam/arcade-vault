"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Leaderboard from "@/components/Leaderboard";
import { formatScore, GAMES, getGame, type GameId } from "@/lib/games";
import { useBest } from "@/lib/storage";
import { useUser } from "@/lib/use-user";

function MyBest({ gameId }: { gameId: GameId }) {
  const user = useUser();
  const best = useBest(gameId, user?.name);

  return (
    <p className="hiscore" style={{ marginTop: 16 }}>
      {user ? (
        <>
          TU MEJOR MARCA:{" "}
          <span style={{ color: "var(--mg)" }}>{formatScore(best)}</span>
        </>
      ) : (
        "INICIA SESIÓN PARA VER TU MEJOR MARCA"
      )}
    </p>
  );
}

export default function HallOfFame() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const gameId: GameId =
    getGame(searchParams.get("juego") ?? "")?.id ?? "snake";

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Juegos">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g.id === gameId}
            className={`btn${g.id === gameId ? " on" : ""}`}
            onClick={() =>
              router.replace(`${pathname}?juego=${g.id}`, { scroll: false })
            }
          >
            {g.title}
          </button>
        ))}
      </div>
      <div className="pnl" role="tabpanel">
        <Leaderboard
          key={gameId}
          gameId={gameId}
          variant="full"
          animate
          highlightMe
        />
        <MyBest gameId={gameId} />
      </div>
    </>
  );
}
