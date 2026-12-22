import type { Metadata } from "next";
import { Suspense } from "react";
import HallOfFame from "@/components/HallOfFame";

export const metadata: Metadata = { title: "Salón de la Fama · ARCADE VAULT" };

export default function HallOfFamePage() {
  return (
    <main className="page">
      <h1
        style={{
          fontSize: "clamp(18px, 4vw, 30px)",
          color: "var(--ye)",
          textShadow: "0 0 14px var(--ye)",
        }}
      >
        SALÓN DE LA FAMA
      </h1>
      <Suspense
        fallback={
          <div className="loader" role="status" aria-label="Cargando" />
        }
      >
        <HallOfFame />
      </Suspense>
    </main>
  );
}
