import { redirect } from "next/navigation";
import { BreakdownSections, GameTypeSwitch, ScoreHero, hasTypedPart, stateLine } from "@/components/score-view";
import { TopBar } from "@/components/top-bar";
import { WideRedirect } from "@/components/wide-redirect";
import { requirePlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { isGameType, type GameType } from "@/lib/game-options";
import { getRivalry } from "@/lib/rivalries";
import { getBreakdown } from "@/lib/scores";

export const metadata = { title: "Pool Score Tracker" };
// Never cached: a game either player saves is in the other's next load.
export const dynamic = "force-dynamic";

export default async function ScorePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const { id } = await params;
  const { type: typeParam } = await searchParams;
  const player = await requirePlayer(`/rivalries/${id}/score`);
  const rivalry = await getRivalry(db(), player.id, id);
  // Rule A1: a non-member is sent to the rivalry page's own no-access page, which shows no name or number.
  if (!rivalry) redirect(`/rivalries/${id}`);

  const type: GameType = isGameType(typeParam) ? typeParam : "8-ball";
  const breakdown = await getBreakdown(db(), player.id, id, type);
  return (
    <>
      <WideRedirect to={`/rivalries/${id}${type === "9-ball" ? "?type=9-ball" : ""}`} />
      <TopBar back={{ href: `/rivalries/${id}${type === "9-ball" ? "?type=9-ball" : ""}`, label: `You v ${rivalry.rivalName}` }} title="Score" />
      <main className="wrap">
        <div className="col">
          <GameTypeSwitch base={`/rivalries/${id}/score`} type={type} />
          <ScoreHero viewerSeat={rivalry.viewerSeat} rivalName={rivalry.rivalName} you={breakdown.overall.you} rival={breakdown.overall.rival} />
          <p className="state">{stateLine(type, rivalry.rivalName, breakdown.overall.you, breakdown.overall.rival, hasTypedPart(breakdown.typedIn))}</p>
          <BreakdownSections breakdown={breakdown} />
        </div>
      </main>
    </>
  );
}
