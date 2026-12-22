"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import Leaderboard from "@/components/Leaderboard";
import ScoresNotice from "@/components/ScoresNotice";
import { isPlayable } from "@/games/registry";
import { formatScore, GAMES, type GameId } from "@/lib/games";
import { fetchMyBest } from "@/lib/scores";
import { useBest } from "@/lib/storage";
import { useRemote } from "@/lib/use-remote";
import { useUser } from "@/lib/use-user";

const PLAYABLE = GAMES.filter((g) => isPlayable(g.id));

function UserBest({ gameId, userId }: { gameId: GameId; userId: string }) {
  const best = useRemote(
    useCallback(() => fetchMyBest(gameId, userId), [gameId, userId]),
  );

  if (best.status !== "ready") return <ScoresNotice state={best} />;
  if (!best.data) return "AÚN NO TIENES MARCA EN ESTE JUEGO.";
  return (
    <>
      TU MEJOR MARCA:{" "}
      <span style={{ color: "var(--mg)" }}>{formatScore(best.data.score)}</span>
      {" · "}PUESTO #{best.data.rank}
    </>
  );
}

function GuestBest({ gameId }: { gameId: GameId }) {
  const best = useBest(gameId);

  if (!best) return "INICIA SESIÓN PARA COMPETIR EN EL RANKING";
  return (
    <>
      TU MEJOR MARCA EN ESTE NAVEGADOR:{" "}
      <span style={{ color: "var(--mg)" }}>{formatScore(best)}</span>
    </>
  );
}

function MyBest({ gameId }: { gameId: GameId }) {
  const user = useUser();

  return (
    <div className="hiscore" style={{ marginTop: 16 }}>
      {user ? (
        <UserBest gameId={gameId} userId={user.id} />
      ) : (
        <GuestBest gameId={gameId} />
      )}
    </div>
  );
}

export default function HallOfFame() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const requested = searchParams.get("juego");
  // Ausente, desconocido o PRÓXIMAMENTE: el primero jugable.
  const gameId = (PLAYABLE.find((g) => g.id === requested) ?? PLAYABLE[0]).id;

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Juegos">
        {PLAYABLE.map((g) => (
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
