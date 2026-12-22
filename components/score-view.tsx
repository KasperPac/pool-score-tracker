import Link from "next/link";
import type { GameType } from "@/lib/game-options";
import type { Breakdown, Tally } from "@/lib/scores";

export function stateLine(type: GameType, rivalName: string, you: number, rival: number): string {
  const games = you + rival;
  if (games === 0) return type === "9-ball" ? "No 9-ball games yet." : "No games yet. Tap who won the first one.";
  const after = `after ${games} ${games === 1 ? "game" : "games"}`;
  if (you === rival) return `Level ${after}`;
  return you > rival ? `You lead by ${you - rival} ${after}` : `${rivalName} leads by ${rival - you} ${after}`;
}

/** The 8-ball / 9-ball switch; `base` is the page's own address. */
export function GameTypeSwitch({ base, type }: { base: string; type: GameType }) {
  return (
    <nav className="switch" aria-label="Game type">
      <Link href={base} aria-current={type === "8-ball"}>
        8-ball
      </Link>
      <Link href={`${base}?type=9-ball`} aria-current={type === "9-ball"}>
        9-ball
      </Link>
    </nav>
  );
}

/** The two big numbers, the viewer on the left. */
export function ScoreHero({ viewerSeat, rivalName, you, rival }: { viewerSeat: 1 | 2; rivalName: string; you: number; rival: number }) {
  const sides = [
    { name: "You", seat: viewerSeat, count: you, behind: you < rival },
    { name: rivalName, seat: viewerSeat === 1 ? 2 : 1, count: rival, behind: rival < you },
  ];
  return (
    <section className="hero" aria-label="Score">
      {sides.map((side) => (
        <div key={side.seat} className={side.behind ? "side behind" : "side"}>
          <span className="nm">
            <i className={`mark p${side.seat}`} aria-hidden="true" />
            <span>{side.name}</span>
          </span>
          <span className="num">{side.count}</span>
        </div>
      ))}
    </section>
  );
}

function Rows({ heading, rows }: { heading: string; rows: (Tally & { key: string; label: string })[] }) {
  return (
    <section className="sec" aria-label={heading}>
      <h2>{heading}</h2>
      <ul className="rows">
        {rows.map((row) => (
          <li key={row.key} data-row={row.label}>
            <span className={row.you < row.rival ? "l lo" : "l"}>{row.you}</span>
            <span className="lbl">{row.label}</span>
            <span className={row.rival < row.you ? "r lo" : "r"}>{row.rival}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Games logged without that detail: one "Not recorded" row, last, and only when there are some, so each list still adds up to the score. */
function notRecorded(none: Tally): (Tally & { key: string; label: string })[] {
  return none.you + none.rival > 0 ? [{ key: "not-recorded", label: "Not recorded", ...none }] : [];
}

/** By venue, and how games were won (all five ways, zeros included). A rivalry with no games of this type lists neither. */
export function BreakdownSections({ breakdown }: { breakdown: Breakdown }) {
  if (breakdown.overall.games === 0) return null;
  return (
    <>
      <Rows heading="By venue" rows={[...breakdown.venues.map((venue) => ({ key: venue.venueId, label: venue.name, you: venue.you, rival: venue.rival })), ...notRecorded(breakdown.venueNone)]} />
      <Rows heading="How games were won" rows={[...breakdown.wonBy.map((way) => ({ key: way.code, label: way.label, you: way.you, rival: way.rival })), ...notRecorded(breakdown.wonByNone)]} />
    </>
  );
}
