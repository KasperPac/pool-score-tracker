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
}

interface CountRow {
  venue_id: string;
  venue_name: string;
  won_by: WonBy;
  you: string;
  rival: string;
}

/** Overall wins, wins at each venue and wins by each "won by" value, for each player, in one type of game. */
export async function getBreakdown(db: Db, viewerId: string, rivalryId: string, type: GameType): Promise<Breakdown> {
  const codes = wonByCodes(type);
  const empty: Breakdown = { overall: { you: 0, rival: 0, games: 0 }, venues: [], wonBy: codes.map((code) => ({ code, label: wonByListLabel(type, code), you: 0, rival: 0 })) };
  if (!isUuid(rivalryId)) return empty;

  const { rows } = await db.query<CountRow>(
    `select v.id as venue_id, v.name as venue_name, g.won_by,
            count(*) filter (where g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as you,
            count(*) filter (where g.winner_seat <> case when r.player_1_id = $1 then 1 else 2 end) as rival
       from games g
       join rivalries r on r.id = g.rivalry_id
       join venues v on v.id = g.venue_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and g.deleted_at is null and g.game_type = $3
      group by v.id, v.name, g.won_by`,
    [viewerId, rivalryId, type],
  );

  const venues = new Map<string, VenueScore>();
  const wonBy = new Map<WonBy, WonByScore>(empty.wonBy.map((entry) => [entry.code, entry]));
  const overall = { you: 0, rival: 0, games: 0 };
  for (const row of rows) {
    const you = Number(row.you);
    const rival = Number(row.rival);
    overall.you += you;
    overall.rival += rival;
    overall.games += you + rival;
    const venue = venues.get(row.venue_id) ?? { venueId: row.venue_id, name: row.venue_name, you: 0, rival: 0 };
    venue.you += you;
    venue.rival += rival;
    venues.set(row.venue_id, venue);
    const way = wonBy.get(row.won_by);
    if (way) {
      way.you += you;
      way.rival += rival;
    }
  }
  const sorted = [...venues.values()].sort((a, b) => b.you + b.rival - (a.you + a.rival) || a.name.localeCompare(b.name) || a.venueId.localeCompare(b.venueId));
  return { overall, venues: sorted, wonBy: empty.wonBy };
}

/** A game taken off the page before the server has answered: what it was, from the viewer's side. */
export interface RemovedGame {
  gameId: string;
  gameType: GameType;
  winner: "me" | "rival";
  venueId: string;
  wonBy: WonBy;
}

/** The breakdown without the games just deleted, so the numbers drop at once (check 10). Games of the other type are ignored. */
export function withoutGames(breakdown: Breakdown, removed: RemovedGame[], type: GameType): Breakdown {
  const gone = removed.filter((game) => game.gameType === type);
  if (gone.length === 0) return breakdown;
  const side = (game: RemovedGame) => (game.winner === "me" ? "you" : "rival");
  const overall = { ...breakdown.overall, games: Math.max(0, breakdown.overall.games - gone.length) };
  const venues = breakdown.venues.map((venue) => ({ ...venue }));
  const wonBy = breakdown.wonBy.map((way) => ({ ...way }));
  for (const game of gone) {
    const key = side(game);
    overall[key] = Math.max(0, overall[key] - 1);
    const venue = venues.find((entry) => entry.venueId === game.venueId);
    if (venue) venue[key] = Math.max(0, venue[key] - 1);
    const way = wonBy.find((entry) => entry.code === game.wonBy);
    if (way) way[key] = Math.max(0, way[key] - 1);
  }
  return { overall, venues: venues.filter((venue) => venue.you + venue.rival > 0), wonBy };
}
