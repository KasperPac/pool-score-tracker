import type { Db } from "./db";
import { isGameType, isWonByFor, type GameType, type WonBy } from "./game-options";
import { getRivalry } from "./rivalries";
import { cleanVenueName } from "./venues";
import { isUuid } from "./validate";

// Games and venues follow the same access rule as rivalries (lib/rivalries.ts): every function takes the
// viewer's id and answers only for a rivalry the viewer is one of the two players of.

export interface Venue {
  id: string;
  name: string;
}

export interface GameRow {
  id: string;
  playedOn: string;
  gameType: GameType;
  /** True when the viewer won this game. */
  viewerWon: boolean;
  venueName: string;
  wonBy: WonBy;
}

export interface Score {
  you: number;
  rival: number;
}

/** The rivalry's venues, the one used by the latest game first, then the others by when they were added. */
export async function listVenues(db: Db, viewerId: string, rivalryId: string): Promise<Venue[]> {
  if (!isUuid(rivalryId)) return [];
  const { rows } = await db.query<Venue>(
    `select v.id, v.name
       from venues v
       join rivalries r on r.id = v.rivalry_id
       left join lateral (select max(g.created_at) as last_used from games g where g.venue_id = v.id and g.deleted_at is null) used on true
      where v.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1)
      order by used.last_used desc nulls last, v.created_at desc, v.id`,
    [viewerId, rivalryId],
  );
  return rows;
}

/** The most recent games of one type, newest day first (all of them when `limit` is null); none when the rivalry isn't the viewer's. */
export async function listLatestGames(db: Db, viewerId: string, rivalryId: string, type: GameType, limit: number | null): Promise<GameRow[]> {
  if (!isUuid(rivalryId)) return [];
  const { rows } = await db.query<{ id: string; played_on: string; game_type: GameType; viewer_won: boolean; venue_name: string; won_by: WonBy }>(
    `select g.id, to_char(g.played_on, 'YYYY-MM-DD') as played_on, g.game_type, v.name as venue_name, g.won_by,
            (g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as viewer_won
       from games g
       join rivalries r on r.id = g.rivalry_id
       join venues v on v.id = g.venue_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and g.deleted_at is null and g.game_type = $3
      order by g.played_on desc, g.created_at desc
      limit $4`, // null: no limit
    [viewerId, rivalryId, type, limit],
  );
  return rows.map((row) => ({ id: row.id, playedOn: row.played_on, gameType: row.game_type, viewerWon: row.viewer_won, venueName: row.venue_name, wonBy: row.won_by }));
}

/** Wins of each side, and games played, in one type of game. */
export async function getScore(db: Db, viewerId: string, rivalryId: string, type: GameType): Promise<Score & { games: number }> {
  if (!isUuid(rivalryId)) return { you: 0, rival: 0, games: 0 };
  const { rows } = await db.query<{ you: string; rival: string }>(
    `select count(*) filter (where g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as you,
            count(*) filter (where g.winner_seat <> case when r.player_1_id = $1 then 1 else 2 end) as rival
       from games g join rivalries r on r.id = g.rivalry_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and g.deleted_at is null and g.game_type = $3`,
    [viewerId, rivalryId, type],
  );
  const you = Number(rows[0]?.you ?? 0);
  const rival = Number(rows[0]?.rival ?? 0);
  return { you, rival, games: you + rival };
}

export interface NewGame {
  /** "me" when the viewer won, "rival" when the other player did. */
  winner: unknown;
  gameType: unknown;
  wonBy: unknown;
  /** A venue already in the rivalry. */
  venueId?: unknown;
  /** A typed venue: matched to an existing one ignoring capitals and spacing, else added. */
  venueName?: unknown;
  /** YYYY-MM-DD. */
  playedOn: unknown;
}

export type LogGameResult = { ok: true; gameId: string; venueId: string } | { ok: false; problem: "not-found" | "invalid" };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar day, no later than tomorrow in UTC (a phone in the far east is already a day ahead of the server). */
export function parsePlayedOn(value: unknown, now: Date = new Date()): string | null {
  if (typeof value !== "string") return null;
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const latest = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  if (date.getTime() > latest || year < 2000) return null;
  return value;
}

/**
 * Logs a game for either player of the rivalry, before or after the rival has joined (winner_seat works with
 * the rival only a typed name). The venue is found or added by name in the rivalry's own list.
 */
export async function logGame(db: Db, viewerId: string, rivalryId: string, input: NewGame, now: Date = new Date()): Promise<LogGameResult> {
  const rivalry = await getRivalry(db, viewerId, rivalryId);
  if (!rivalry) return { ok: false, problem: "not-found" };

  const winner = input.winner;
  const type = input.gameType;
  const playedOn = parsePlayedOn(input.playedOn, now);
  if ((winner !== "me" && winner !== "rival") || !isGameType(type) || !isWonByFor(type, input.wonBy) || !playedOn) return { ok: false, problem: "invalid" };

  let venueId: string | null = null;
  if (typeof input.venueId === "string" && input.venueId) {
    if (!isUuid(input.venueId)) return { ok: false, problem: "invalid" };
    const { rows } = await db.query<{ id: string }>(`select id from venues where id = $1 and rivalry_id = $2`, [input.venueId, rivalryId]);
    venueId = rows[0]?.id ?? null;
  } else if (typeof input.venueName === "string") {
    const name = cleanVenueName(input.venueName);
    if (name) {
      await db.query(`insert into venues (rivalry_id, name) values ($1, $2) on conflict do nothing`, [rivalryId, name]);
      const { rows } = await db.query<{ id: string }>(
        `select id from venues where rivalry_id = $1 and lower(regexp_replace(btrim(name), '\\s+', ' ', 'g')) = lower($2)`,
        [rivalryId, name],
      );
      venueId = rows[0]?.id ?? null;
    }
  }
  if (!venueId) return { ok: false, problem: "invalid" };

  const { rows } = await db.query<{ id: string }>(
    `insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, won_by, created_by)
     select r.id, $3, $4, case when ($5 = 'me') = (r.player_1_id = $1) then 1 else 2 end, $6, $7, $1
       from rivalries r
      where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1)
     returning id`,
    [viewerId, rivalryId, playedOn, type, winner, venueId, input.wonBy],
  );
  if (!rows[0]) return { ok: false, problem: "not-found" };
  return { ok: true, gameId: rows[0].id, venueId };
}
