import type { Metadata } from "next";
import { Suspense } from "react";
import { HallOfFame, type Boards } from "@/components/hall-of-fame";
import { SCORE_TABLES, getTopScores, type GameId } from "@/lib/leaderboard";

export const metadata: Metadata = { title: "Salón de la Fama · Arcade Vault" };

async function SalonData() {
  let boards: Boards = {};
  let failed = false;
  try {
    const ids = Object.keys(SCORE_TABLES) as GameId[];
    const entries = await Promise.all(
      ids.map(async (id) => [id, await getTopScores(id, 12)] as const),
    );
    boards = Object.fromEntries(entries);
  } catch {
    failed = true;
  }
  return <HallOfFame boards={boards} failed={failed} />;
}

export default function SalonPage() {
  return (
    <Suspense
      fallback={
        <div className="av-hall fade-in">
          <div className="hall-head">
            <h1>SALÓN DE LA FAMA</h1>
            <p className="pixel" style={{ fontSize: 10 }}>
              CARGANDO…
            </p>
          </div>
        </div>
      }
    >
      <SalonData />
    </Suspense>
  );
}
