import type { Db } from "./db";
import { wonByCodes, wonByListLabel, type GameType, type WonBy } from "./game-options";
import { isUuid } from "./validate";

// The score page's numbers. Like every function in lib/games.ts, each takes the viewer's id and counts only
// games of a rivalry the viewer is one of the two players of; anyone else gets zeros and empty lists.
// One type of game at a time: an 8-ball game never counts in the 9-ball numbers, and the reverse.

export interface Tally {
  you: number;
  rival: number;
}

export interface VenueScore extends Tally {
  venueId: string;
  name: string;
}

export interface WonByScore extends Tally {
  code: WonBy;
  label: string;
}

export interface Breakdown {
  overall: Tally & { games: number };
  /** Venues with at least one game of this type, the busiest first. */
  venues: VenueScore[];
  /** Every way of winning this type of game, in the sheet's order, zeros included. */
  wonBy: WonByScore[];
  /** Games logged without a pub: counted in the overall score, shown as "Not recorded". */
  venueNone: Tally;
  /** Games logged without a way of winning. */
  wonByNone: Tally;
  /** PST-1c: the typed score minus the games counted, for each player (can be negative). Shown as "Typed in"; it is part of `overall`. */
  typedIn: Tally;
}

interface CountRow {
  venue_id: string | null;
  venue_name: string | null;
  won_by: WonBy | null;
  you: string;
  rival: string;
}

/** Overall wins, wins at each venue and wins by each "won by" value, for each player, in one type of game. */
export async function getBreakdown(db: Db, viewerId: string, rivalryId: string, type: GameType): Promise<Breakdown> {
  const codes = wonByCodes(type);
  const empty: Breakdown = { overall: { you: 0, rival: 0, games: 0 }, venues: [], wonBy: codes.map((code) => ({ code, label: wonByListLabel(type, code), you: 0, rival: 0 })), venueNone: { you: 0, rival: 0 }, wonByNone: { you: 0, rival: 0 }, typedIn: { you: 0, rival: 0 } };
  if (!isUuid(rivalryId)) return empty;

  const { rows } = await db.query<CountRow>(
    `select v.id as venue_id, v.name as venue_name, g.won_by,
            count(*) filter (where g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as you,
            count(*) filter (where g.winner_seat <> case when r.player_1_id = $1 then 1 else 2 end) as rival
       from games g
       join rivalries r on r.id = g.rivalry_id
       left join venues v on v.id = g.venue_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is null and g.game_type = $3
      group by v.id, v.name, g.won_by`,
    [viewerId, rivalryId, type],
  );

  const venues = new Map<string, VenueScore>();
  const wonBy = new Map<WonBy, WonByScore>(empty.wonBy.map((entry) => [entry.code, entry]));
  const overall = { you: 0, rival: 0, games: 0 };
  const venueNone = { you: 0, rival: 0 };
  const wonByNone = { you: 0, rival: 0 };
  for (const row of rows) {
    const you = Number(row.you);
    const rival = Number(row.rival);
    overall.you += you;
    overall.rival += rival;
    overall.games += you + rival;
    if (row.venue_id && row.venue_name) {
      const venue = venues.get(row.venue_id) ?? { venueId: row.venue_id, name: row.venue_name, you: 0, rival: 0 };
      venue.you += you;
      venue.rival += rival;
      venues.set(row.venue_id, venue);
    } else {
      venueNone.you += you;
      venueNone.rival += rival;
    }
    const way = row.won_by ? wonBy.get(row.won_by) : undefined;
    if (way) {
      way.you += you;
      way.rival += rival;
    } else {
      wonByNone.you += you;
      wonByNone.rival += rival;
    }
  }
  const { rows: typed } = await db.query<{ you: number; rival: number }>(
    `select case when r.player_1_id = $1 then a.seat1 else a.seat2 end as you, case when r.player_1_id = $1 then a.seat2 else a.seat1 end as rival
       from score_adjustments a join rivalries r on r.id = a.rivalry_id
      where a.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and a.game_type = $3`,
    [viewerId, rivalryId, type],
  );
  const typedIn = { you: typed[0]?.you ?? 0, rival: typed[0]?.rival ?? 0 };
  // A score never shows below 0 (typed 2–0 over five logged games, then all five deleted): the "Typed in" line still shows the difference.
  overall.you = Math.max(0, overall.you + typedIn.you);
  overall.rival = Math.max(0, overall.rival + typedIn.rival);
  const sorted = [...venues.values()].sort((a, b) => b.you + b.rival - (a.you + a.rival) || a.name.localeCompare(b.name) || a.venueId.localeCompare(b.venueId));
  return { overall, venues: sorted, wonBy: empty.wonBy, venueNone, wonByNone, typedIn };
}

/** A game taken off the page before the server has answered: what it was, from the viewer's side. */
export interface RemovedGame {
  gameId: string;
  gameType: GameType;
  winner: "me" | "rival";
  venueId: string | null;
  wonBy: WonBy | null;
}

/** A game counted on the page before the server has answered (a one-tap log), with the details chosen so far. */
export interface AddedGame {
  gameType: GameType;
  winner: "me" | "rival";
  venueId: string | null;
  /** A pub just typed, not yet in the rivalry's list. */
  venueName: string | null;
  wonBy: WonBy | null;
}

type Side = "you" | "rival";

/** Takes one game off (sign -1) or puts one on (sign 1) every number it is part of. */
function apply(breakdown: Breakdown, game: { winner: "me" | "rival"; venueId: string | null; venueName?: string | null; wonBy: WonBy | null }, sign: 1 | -1): Breakdown {
  const key: Side = game.winner === "me" ? "you" : "rival";
  const move = (value: number) => Math.max(0, value + sign);
  const overall = { ...breakdown.overall, [key]: move(breakdown.overall[key]), games: Math.max(0, breakdown.overall.games + sign) };
  let venues = breakdown.venues.map((venue) => ({ ...venue }));
  let venueNone = { ...breakdown.venueNone };
  const venue = game.venueId ? venues.find((entry) => entry.venueId === game.venueId) : undefined;
  if (venue) venue[key] = move(venue[key]);
  else if (game.venueId || game.venueName) {
    // A pub the page doesn't list yet: its own row, named as typed, until the server's numbers arrive.
    const id = game.venueId ?? `new:${game.venueName?.toLowerCase()}`;
    const existing = venues.find((entry) => entry.venueId === id);
    if (existing) existing[key] = move(existing[key]);
    else if (sign === 1) venues.push({ venueId: id, name: game.venueName ?? "", you: key === "you" ? 1 : 0, rival: key === "rival" ? 1 : 0 });
  } else venueNone = { ...venueNone, [key]: move(venueNone[key]) };
  const wonBy = breakdown.wonBy.map((way) => ({ ...way }));
  let wonByNone = { ...breakdown.wonByNone };
  const way = game.wonBy ? wonBy.find((entry) => entry.code === game.wonBy) : undefined;
  if (way) way[key] = move(way[key]);
  else wonByNone = { ...wonByNone, [key]: move(wonByNone[key]) };
  venues = venues.filter((entry) => entry.you + entry.rival > 0);
  return { overall, venues, wonBy, venueNone, wonByNone, typedIn: breakdown.typedIn };
}

/** The breakdown without the games just deleted, so the numbers drop at once (check 10). Games of the other type are ignored. */
export function withoutGames(breakdown: Breakdown, removed: RemovedGame[], type: GameType): Breakdown {
  return removed.filter((game) => game.gameType === type).reduce((current, game) => apply(current, game, -1), breakdown);
}

/** The breakdown plus the games just tapped, so the score goes up before the save returns (PST-1b). Games of the other type are ignored. */
export function withGames(breakdown: Breakdown, added: AddedGame[], type: GameType): Breakdown {
  return added.filter((game) => game.gameType === type).reduce((current, game) => apply(current, game, 1), breakdown);
}
