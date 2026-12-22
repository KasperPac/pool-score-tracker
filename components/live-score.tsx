"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { GameType } from "@/lib/game-options";
import { withGames, withoutGames, type Breakdown } from "@/lib/scores";
import { BreakdownSections, GameTypeSwitch, ScoreHero, hasTypedPart, stateLine } from "./score-view";
import { dayLabel } from "@/lib/dates";
import { wonByListLabel } from "@/lib/game-options";
import { ShownTypeSync, useAdded, useShownType, useTypedOverride, type TypedOverride } from "./added-games";
import { useRemoved } from "./undo-bar";

// The rivalry page's numbers and list, minus any game just deleted: the server's answer arrives a moment
// after the delete, but the game must be gone from the list and every number at once (check 10, step 10.1).

interface ScoreProps {
  type: GameType;
  breakdown: Breakdown;
  /** The ids of the games the server's numbers already count, so a game tapped a moment ago is counted once. */
  knownIds: string[];
}

/** The server's numbers, minus the games just deleted, plus the games just tapped. */
function useLive({ type, breakdown, knownIds }: ScoreProps): Breakdown {
  const removed = useRemoved();
  const added = useAdded(knownIds);
  const override = useTypedOverride();
  return withTyped(withGames(withoutGames(breakdown, removed, type), added, type), override, type);
}

/** A typed score just saved shows at once: the score is what was typed, and "Typed in" is its difference from the games counted. */
function withTyped(breakdown: Breakdown, override: TypedOverride | null, type: GameType): Breakdown {
  if (override?.reset) return { ...breakdown, overall: { you: 0, rival: 0, games: 0 }, typedIn: { you: 0, rival: 0 } };
  if (!override || override.gameType !== type) return breakdown;
  const counted = { you: breakdown.overall.you - breakdown.typedIn.you, rival: breakdown.overall.rival - breakdown.typedIn.rival };
  return { ...breakdown, overall: { ...breakdown.overall, you: override.you, rival: override.rival }, typedIn: { you: override.you - counted.you, rival: override.rival - counted.rival } };
}

/** The page's own type in full, and the other type's totals, so the score can show the type just chosen in the details before the address has moved. */
interface TypedScoreProps {
  type: GameType;
  breakdown: Breakdown;
  otherOverall: Breakdown["overall"];
  /** The other type's typed part (PST-1c), so its line and "Typed in" are right when the details have moved the screen to it. */
  otherTypedIn: Breakdown["typedIn"];
  knownIdsByType: Record<GameType, string[]>;
}

export function useLiveShown({ type, breakdown, otherOverall, otherTypedIn, knownIdsByType }: TypedScoreProps): { shown: GameType; live: Breakdown } {
  const shown = useShownType(type);
  const base: Breakdown = shown === type ? breakdown : { overall: otherOverall, venues: [], wonBy: [], venueNone: { you: 0, rival: 0 }, wonByNone: { you: 0, rival: 0 }, typedIn: otherTypedIn };
  return { shown, live: useLive({ type: shown, breakdown: base, knownIds: knownIdsByType[shown] }) };
}

/** The 8-ball / 9-ball switch, on the type just chosen in the details when there is one. */
export function LiveSwitch({ base, type }: { base: string; type: GameType }) {
  return (
    <>
      <ShownTypeSync pageType={type} />
      <GameTypeSwitch base={base} type={useShownType(type)} />
    </>
  );
}

export function LiveHero({ viewerSeat, rivalName, ...score }: TypedScoreProps & { viewerSeat: 1 | 2; rivalName: string }) {
  const { overall } = useLiveShown(score).live;
  return <ScoreHero viewerSeat={viewerSeat} rivalName={rivalName} you={overall.you} rival={overall.rival} />;
}

export function LiveState({ rivalName, ...score }: TypedScoreProps & { rivalName: string }) {
  const { shown, live } = useLiveShown(score);
  return <p className="state">{stateLine(shown, rivalName, live.overall.you, live.overall.rival, hasTypedPart(live.typedIn))}</p>;
}

/** The names and ways of winning stay on the page's own type until the address has moved. */
export function LiveBreakdown({ type, breakdown, knownIdsByType }: TypedScoreProps) {
  return <BreakdownSections breakdown={useLive({ type, breakdown, knownIds: knownIdsByType[type] })} />;
}

/** "All N games", with N counting only the games still there. */
export function LiveAllGames({ shown, href, ...score }: ScoreProps & { shown: number; href: string }) {
  const total = useLive(score).overall.games;
  const removed = useRemoved().filter((game) => game.gameType === score.type).length;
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

/**
 * The games just tapped, at the top of Latest games before the server's list has them. With `empty` it is its own
 * "Latest games" section (the rivalry had no games to list); without it, it sits inside the list.
 */
export function PendingRows({ type, knownIds, rivalName, viewerSeat, today, empty }: { type: GameType; knownIds: string[]; rivalName: string; viewerSeat: 1 | 2; today: string; empty?: boolean }) {
  const pending = useAdded(knownIds).filter((game) => game.gameType === type);
  if (pending.length === 0) return null;
  const rows = [...pending].reverse().map((game) => (
    <li key={game.key} className={game.winner === "me" ? "game mine" : "game theirs"}>
      <div className="row">
        <i className={`mark sm p${game.winner === "me" ? viewerSeat : viewerSeat === 1 ? 2 : 1}`} aria-hidden="true" />
        <div>
          <b>{game.winner === "me" ? "You won" : `${rivalName} won`}</b>
          <small>{game.wonBy ? wonByListLabel(game.gameType, game.wonBy) : "Tap to add details"}</small>
        </div>
      </div>
    </li>
  ));
  const day = <li key="day" className="day">{dayLabel(pending[0].playedOn, today)}</li>;
  if (!empty) return <>{day}{rows}</>;
  return (
    <section className="sec">
      <h2>Latest games</h2>
      <ul className="games">{day}{rows}</ul>
    </section>
  );
}

