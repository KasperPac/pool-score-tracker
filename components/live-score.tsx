"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { GameType } from "@/lib/game-options";
import { withoutGames, type Breakdown } from "@/lib/scores";
import { BreakdownSections, ScoreHero, stateLine } from "./score-view";
import { useRemoved } from "./undo-bar";

// The rivalry page's numbers and list, minus any game just deleted: the server's answer arrives a moment
// after the delete, but the game must be gone from the list and every number at once (check 10, step 10.1).

interface ScoreProps {
  type: GameType;
  breakdown: Breakdown;
}

export function LiveHero({ type, breakdown, viewerSeat, rivalName }: ScoreProps & { viewerSeat: 1 | 2; rivalName: string }) {
  const { overall } = withoutGames(breakdown, useRemoved(), type);
  return <ScoreHero viewerSeat={viewerSeat} rivalName={rivalName} you={overall.you} rival={overall.rival} />;
}

export function LiveState({ type, breakdown, rivalName }: ScoreProps & { rivalName: string }) {
  const { overall } = withoutGames(breakdown, useRemoved(), type);
  return <p className="state">{stateLine(type, rivalName, overall.you, overall.rival)}</p>;
}

export function LiveBreakdown({ type, breakdown }: ScoreProps) {
  return <BreakdownSections breakdown={withoutGames(breakdown, useRemoved(), type)} />;
}

/** "All N games", with N counting only the games still there. */
export function LiveAllGames({ type, breakdown, shown, href }: ScoreProps & { shown: number; href: string }) {
  const removed = useRemoved().filter((game) => game.gameType === type).length;
  const total = breakdown.overall.games - removed;
  if (total <= shown - removed) return null;
  return (
    <Link className="link" href={href}>{`All ${total} games`}</Link>
  );
}

/** Shows its children unless every one of the given games has just been deleted. */
export function HideWhenDeleted({ ids, children }: { ids: string[]; children: ReactNode }) {
  const removed = useRemoved();
  if (ids.length > 0 && ids.every((id) => removed.some((game) => game.gameId === id))) return null;
  return <>{children}</>;
}
