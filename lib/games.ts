import type { Db } from "./db";
import { isGameType, isWonByFor, type GameType, type WonBy } from "./game-options";
import { getRivalry } from "./rivalries";
import { badgesEarnedBy, type Badge } from "./standings";
import { cleanFreeText, NOTE_MAX } from "./text";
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
  /** Null when the game was logged without a pub. */
  venueId: string | null;
  venueName: string | null;
  /** Null when the game was logged without a way of winning. */
  wonBy: WonBy | null;
  /** "you" when the viewer last edited the game, the rival's name when they did, null when never edited. */
  editedBy: "you" | "rival" | null;
  /** Who logged the game, from the viewer's side, and the day. */
  loggedBy: "you" | "rival";
  loggedOn: string;
  /** PST-2: who broke, from the viewer's side; null when not recorded (every game logged before PST-2). */
  brokeBy: "you" | "rival" | null;
  /** Only ever true when the player who broke won. */
  breakAndDish: boolean;
  /** The note on the game (up to 280 characters), with who changed it after it was first written; null when there is none. */
  note: { text: string; editedBy: "you" | "rival" | null } | null;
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
      where v.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null
      order by used.last_used desc nulls last, v.created_at desc, v.id`,
    [viewerId, rivalryId],
  );
  return rows;
}

/** The most recent games of one type, newest day first (all of them when `limit` is null); none when the rivalry isn't the viewer's. */
export async function listLatestGames(db: Db, viewerId: string, rivalryId: string, type: GameType, limit: number | null): Promise<GameRow[]> {
  if (!isUuid(rivalryId)) return [];
  const { rows } = await db.query<{
    id: string;
    played_on: string;
    game_type: GameType;
    viewer_won: boolean;
    venue_id: string | null;
    venue_name: string | null;
    won_by: WonBy | null;
    edited_by: string | null;
    created_by: string;
    logged_on: string;
    viewer_seat: 1 | 2;
    broke_seat: 1 | 2 | null;
    break_and_dish: boolean;
    note: string | null;
    note_by: string | null;
    note_edited: boolean;
  }>(
    `select g.id, to_char(g.played_on, 'YYYY-MM-DD') as played_on, g.game_type, g.venue_id, v.name as venue_name, g.won_by,
            g.edited_by, g.created_by, to_char(g.created_at at time zone 'UTC', 'YYYY-MM-DD') as logged_on,
            (g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as viewer_won, case when r.player_1_id = $1 then 1 else 2 end as viewer_seat,
            g.broke_seat, g.break_and_dish, g.note, g.note_by, g.note_edited
       from games g
       join rivalries r on r.id = g.rivalry_id
       left join venues v on v.id = g.venue_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is null and g.game_type = $3
      order by g.played_on desc, g.created_at desc
      limit $4`, // null: no limit
    [viewerId, rivalryId, type, limit],
  );
  return rows.map((row) => ({
    id: row.id,
    playedOn: row.played_on,
    gameType: row.game_type,
    viewerWon: row.viewer_won,
    venueId: row.venue_id,
    venueName: row.venue_name,
    wonBy: row.won_by,
    editedBy: row.edited_by === null ? null : row.edited_by === viewerId ? "you" : "rival",
    loggedBy: row.created_by === viewerId ? "you" : "rival",
    loggedOn: row.logged_on,
    brokeBy: row.broke_seat === null ? null : row.broke_seat === row.viewer_seat ? "you" : "rival",
    breakAndDish: row.break_and_dish,
    note: row.note === null ? null : { text: row.note, editedBy: row.note_edited && row.note_by ? (row.note_by === viewerId ? "you" : "rival") : null },
  }));
}

/** The type of the rivalry's latest game (by when it was logged), or null when it has none. */
export async function lastGameType(db: Db, viewerId: string, rivalryId: string): Promise<GameType | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query<{ game_type: GameType }>(
    `select g.game_type
       from games g join rivalries r on r.id = g.rivalry_id
      where g.rivalry_id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is null
      order by g.created_at desc, g.id
      limit 1`,
    [viewerId, rivalryId],
  );
  return rows[0]?.game_type ?? null;
}

/** Wins of each side, and games played, in one type of game. */
export async function getScore(db: Db, viewerId: string, rivalryId: string, type: GameType): Promise<Score & { games: number }> {
  if (!isUuid(rivalryId)) return { you: 0, rival: 0, games: 0 };
  // The score is the counted games plus any typed score (PST-1c), never below 0; `games` counts only real games.
  const { rows } = await db.query<{ you: string; rival: string; adj_you: number | null; adj_rival: number | null }>(
    `select count(*) filter (where g.winner_seat = case when r.player_1_id = $1 then 1 else 2 end) as you,
            count(*) filter (where g.winner_seat <> case when r.player_1_id = $1 then 1 else 2 end) as rival,
            (select case when r.player_1_id = $1 then a.seat1 else a.seat2 end from score_adjustments a where a.rivalry_id = r.id and a.game_type = $3) as adj_you,
            (select case when r.player_1_id = $1 then a.seat2 else a.seat1 end from score_adjustments a where a.rivalry_id = r.id and a.game_type = $3) as adj_rival
       from rivalries r left join games g on g.rivalry_id = r.id and g.deleted_at is null and g.game_type = $3
      where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null
      group by r.id, r.player_1_id`,
    [viewerId, rivalryId, type],
  );
  const you = Number(rows[0]?.you ?? 0);
  const rival = Number(rows[0]?.rival ?? 0);
  return { you: Math.max(0, you + (rows[0]?.adj_you ?? 0)), rival: Math.max(0, rival + (rows[0]?.adj_rival ?? 0)), games: you + rival };
}

export interface NewGame {
  /** "me" when the viewer won, "rival" when the other player did. */
  winner: unknown;
  gameType: unknown;
  /** Optional: left out, null or empty means "not recorded". */
  wonBy?: unknown;
  /** A venue already in the rivalry. */
  venueId?: unknown;
  /** A typed venue: matched to an existing one ignoring capitals and spacing, else added. */
  venueName?: unknown;
  /** YYYY-MM-DD. */
  playedOn: unknown;
  /** Details filled in after the one-tap log: the game isn't marked "edited by". */
  fill?: unknown;
  /** Made by the page for each tap; a repeat of the same key answers with the game already saved. */
  saveKey?: unknown;
  /** PST-2, optional: "me" or "rival" for who broke; null or "" for not recorded. On an edit, left out keeps what is saved. */
  brokeBy?: unknown;
  /** PST-2, optional: true only when the player who broke won. On an edit, left out keeps it while the breaker is still the winner. */
  breakAndDish?: unknown;
  /** PST-2, optional: up to 280 characters; null or only spaces clears it. On an edit, left out keeps what is saved. */
  note?: unknown;
}

/** `badges`: the badges this game earned (a game can earn two at once), so the logger can be told right away. */
export type LogGameResult = { ok: true; gameId: string; venueId: string | null; badges: Badge[] } | { ok: false; problem: "not-found" | "invalid" };
export type EditGameResult = { ok: true; gameId: string } | { ok: false; problem: "not-found" | "invalid" };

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

interface Checked {
  winner: "me" | "rival";
  type: GameType;
  wonBy: WonBy | null;
  playedOn: string;
  venueId: string | null;
  /** undefined: left out (an edit keeps what is saved). */
  brokeBy: "me" | "rival" | null | undefined;
  breakAndDish: boolean | undefined;
  /** undefined: left out; null: no note. */
  note: string | null | undefined;
}

/** The PST-2 details of a game as given: who broke, break-and-dish and a note; null when any is not valid. */
function checkDetails(input: NewGame): Pick<Checked, "brokeBy" | "breakAndDish" | "note"> | null {
  let brokeBy: Checked["brokeBy"];
  if (input.brokeBy === undefined) brokeBy = undefined;
  else if (input.brokeBy === null || input.brokeBy === "") brokeBy = null;
  else if (input.brokeBy === "me" || input.brokeBy === "rival") brokeBy = input.brokeBy;
  else return null;
  if (input.breakAndDish !== undefined && input.breakAndDish !== null && typeof input.breakAndDish !== "boolean") return null;
  const note = input.note === undefined ? undefined : cleanFreeText(input.note, NOTE_MAX);
  if (note === "invalid") return null;
  return { brokeBy, breakAndDish: input.breakAndDish ?? undefined, note };
}

/** Checks a game's fields and finds or adds its venue in the rivalry's own list; null when anything is not valid. */
async function checkGame(db: Db, rivalryId: string, input: NewGame, now: Date): Promise<Checked | null> {
  const winner = input.winner;
  const type = input.gameType;
  const playedOn = parsePlayedOn(input.playedOn, now);
  if ((winner !== "me" && winner !== "rival") || !isGameType(type) || !playedOn) return null;
  // A way of winning is optional, but one that is given must be one of this type's five.
  const noWonBy = input.wonBy === undefined || input.wonBy === null || input.wonBy === "";
  if (!noWonBy && !isWonByFor(type, input.wonBy)) return null;
  // Everything is checked before a pub is added, so a refused save changes nothing.
  const details = checkDetails(input);
  if (!details) return null;

  let venueId: string | null = null;
  if (typeof input.venueId === "string" && input.venueId) {
    if (!isUuid(input.venueId)) return null;
    const { rows } = await db.query<{ id: string }>(`select id from venues where id = $1 and rivalry_id = $2`, [input.venueId, rivalryId]);
    venueId = rows[0]?.id ?? null;
    if (!venueId) return null; // a pub that isn't this rivalry's is a mistake, not "not recorded"
  } else if (typeof input.venueName === "string") {
    const name = cleanVenueName(input.venueName);
    if (input.venueName.trim() && !name) return null; // too long: a mistake, not "no pub"
    if (name) {
      await db.query(`insert into venues (rivalry_id, name) values ($1, $2) on conflict do nothing`, [rivalryId, name]);
      const { rows } = await db.query<{ id: string }>(
        `select id from venues where rivalry_id = $1 and lower(regexp_replace(btrim(name), '\\s+', ' ', 'g')) = lower($2)`,
        [rivalryId, name],
      );
      venueId = rows[0]?.id ?? null;
    }
  }
  return { winner, type, wonBy: noWonBy ? null : (input.wonBy as WonBy), playedOn, venueId, ...details };
}

/**
 * Logs a game for either player of the rivalry, before or after the rival has joined (winner_seat works with
 * the rival only a typed name). The venue is found or added by name in the rivalry's own list.
 * A save key already used by this player for this rivalry answers with that game and stores nothing more.
 */
export async function logGame(db: Db, viewerId: string, rivalryId: string, input: NewGame, now: Date = new Date()): Promise<LogGameResult> {
  const rivalry = await getRivalry(db, viewerId, rivalryId);
  if (!rivalry) return { ok: false, problem: "not-found" };

  let saveKey: string | null = null;
  if (input.saveKey !== undefined && input.saveKey !== null) {
    if (typeof input.saveKey !== "string" || !isUuid(input.saveKey)) return { ok: false, problem: "invalid" };
    saveKey = input.saveKey;
    const { rows } = await db.query<{ id: string; venue_id: string | null; rivalry_id: string }>(
      `select id, venue_id, rivalry_id from games where created_by = $1 and save_key = $2`,
      [viewerId, saveKey],
    );
    if (rows[0]) return rows[0].rivalry_id === rivalryId ? { ok: true, gameId: rows[0].id, venueId: rows[0].venue_id, badges: await badgesEarnedBy(db, viewerId, rivalryId, rows[0].id) } : { ok: false, problem: "invalid" };
  }

  const checked = await checkGame(db, rivalryId, input, now);
  if (!checked) return { ok: false, problem: "invalid" };
  // Break-and-dish needs a breaker who won; a game logged without details has neither.
  if (checked.breakAndDish === true && (checked.brokeBy === undefined || checked.brokeBy !== checked.winner)) return { ok: false, problem: "invalid" };

  const { rows } = await db.query<{ id: string }>(
    `insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, won_by, created_by, save_key, broke_seat, break_and_dish, note, note_by, note_at)
     select r.id, $3, $4, case when ($5 = 'me') = (r.player_1_id = $1) then 1 else 2 end, $6::uuid, $7::text, $1, $8,
            case when $9::text is null then null when ($9 = 'me') = (r.player_1_id = $1) then 1 else 2 end::smallint, $10::boolean,
            $11::text, case when $11::text is null then null else $1::uuid end, case when $11::text is null then null else now() end
       from rivalries r
      where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null
     on conflict (created_by, save_key) where save_key is not null do nothing
     returning id`,
    [viewerId, rivalryId, checked.playedOn, checked.type, checked.winner, checked.venueId, checked.wonBy, saveKey, checked.brokeBy ?? null, checked.breakAndDish === true, checked.note ?? null],
  );
  if (rows[0]) return { ok: true, gameId: rows[0].id, venueId: checked.venueId, badges: await badgesEarnedBy(db, viewerId, rivalryId, rows[0].id) };
  // Two copies of one save arrived together and the other got in first: answer with its game.
  const { rows: same } = await db.query<{ id: string; venue_id: string | null }>(`select id, venue_id from games where created_by = $1 and save_key = $2 and rivalry_id = $3`, [viewerId, saveKey, rivalryId]);
  return same[0] ? { ok: true, gameId: same[0].id, venueId: same[0].venue_id, badges: await badgesEarnedBy(db, viewerId, rivalryId, same[0].id) } : { ok: false, problem: "not-found" };
}

/**
 * Changes a game's winner, venue, type, "won by" and date, for either player of the rivalry. The game then shows
 * "edited by" the viewer, but only when something really changed. `fill` (details of a just-logged game) skips the mark only for a game the viewer logged, with winner and date unchanged, and only filling an empty pub or way of winning. A game that is deleted, or not in this rivalry, is not found.
 */
export async function editGame(db: Db, viewerId: string, rivalryId: string, gameId: string, input: NewGame, now: Date = new Date()): Promise<EditGameResult> {
  if (!isUuid(gameId)) return { ok: false, problem: "not-found" };
  const rivalry = await getRivalry(db, viewerId, rivalryId);
  if (!rivalry) return { ok: false, problem: "not-found" };
  const { rows: existing } = await db.query<{ id: string; broke_seat: 1 | 2 | null; break_and_dish: boolean; note: string | null; note_by: string | null; note_edited: boolean }>(
    `select id, broke_seat, break_and_dish, note, note_by, note_edited from games where id = $1 and rivalry_id = $2 and deleted_at is null`,
    [gameId, rivalryId],
  );
  if (!existing[0]) return { ok: false, problem: "not-found" };

  const checked = await checkGame(db, rivalryId, input, now);
  if (!checked) return { ok: false, problem: "invalid" };

  // Who broke, break-and-dish and the note: anything left out stays as saved. Break-and-dish never outlives its rule: it
  // needs a breaker who won, so a winner changed to the other player clears it, and asking for it on a breaker who lost is refused.
  const seatOf = (side: "me" | "rival") => ((side === "me") === (rivalry.viewerSeat === 1) ? 1 : 2);
  const winnerSeat = seatOf(checked.winner);
  const brokeSeat = checked.brokeBy === undefined ? existing[0].broke_seat : checked.brokeBy === null ? null : seatOf(checked.brokeBy);
  const breakWon = brokeSeat !== null && brokeSeat === winnerSeat;
  if (checked.breakAndDish === true && !breakWon) return { ok: false, problem: "invalid" };
  const breakAndDish = checked.breakAndDish === undefined ? existing[0].break_and_dish && breakWon : checked.breakAndDish;
  const before = existing[0];
  const note = checked.note === undefined ? before.note : checked.note;
  const noteChanged = note !== before.note;
  const noteBy = note === null ? null : noteChanged ? viewerId : before.note_by;
  const noteEdited = note === null ? false : noteChanged ? before.note !== null : before.note_edited;

  const { rows } = await db.query<{ id: string }>(
    `update games g
        set played_on = $4::date, game_type = $5, winner_seat = n.seat, venue_id = $7::uuid, won_by = $8::text,
            edited_by = case when not ($9::boolean and g.created_by = $1 and g.played_on = $4::date and g.winner_seat = n.seat and (g.venue_id is null or g.venue_id is not distinct from $7::uuid) and (g.won_by is null or g.won_by is not distinct from $8::text or g.game_type <> $5)) and (g.played_on, g.game_type, g.winner_seat, g.venue_id, g.won_by) is distinct from ($4::date, $5, n.seat, $7::uuid, $8::text) then $1::uuid else g.edited_by end,
            edited_at = case when not ($9::boolean and g.created_by = $1 and g.played_on = $4::date and g.winner_seat = n.seat and (g.venue_id is null or g.venue_id is not distinct from $7::uuid) and (g.won_by is null or g.won_by is not distinct from $8::text or g.game_type <> $5)) and (g.played_on, g.game_type, g.winner_seat, g.venue_id, g.won_by) is distinct from ($4::date, $5, n.seat, $7::uuid, $8::text) then now() else g.edited_at end,
            broke_seat = $10::smallint, break_and_dish = $11::boolean,
            note = $12::text, note_by = $13::uuid, note_edited = $14::boolean, note_at = case when $15::boolean then now() when $12::text is null then null else g.note_at end
       from (select r.id, (case when ($6 = 'me') = (r.player_1_id = $1) then 1 else 2 end)::smallint as seat
               from rivalries r where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null) n
      where g.id = $3 and g.rivalry_id = n.id and g.deleted_at is null
      returning g.id`,
    [viewerId, rivalryId, gameId, checked.playedOn, checked.type, checked.winner, checked.venueId, checked.wonBy, input.fill === true, brokeSeat, breakAndDish, note, noteBy, noteEdited, noteChanged && note !== null],
  );
  return rows[0] ? { ok: true, gameId: rows[0].id } : { ok: false, problem: "not-found" };
}

export type DeleteGameResult = { ok: true } | { ok: false; problem: "not-found" };

/** Deletes a game for either player of the rivalry. The row is kept (deleted_at) so Undo can bring it back; every list and score skips it. */
export async function deleteGame(db: Db, viewerId: string, rivalryId: string, gameId: string): Promise<DeleteGameResult> {
  if (!isUuid(gameId) || !isUuid(rivalryId)) return { ok: false, problem: "not-found" };
  const { rows } = await db.query<{ id: string }>(
    `update games g set deleted_at = now(), deleted_by = $1
       from rivalries r
      where g.id = $3 and g.rivalry_id = r.id and r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is null
      returning g.id`,
    [viewerId, rivalryId, gameId],
  );
  return rows[0] ? { ok: true } : { ok: false, problem: "not-found" };
}

/** Brings back a game the viewer deleted, with all its details. A game that isn't deleted, or was deleted by the other player, is not found. */
export async function undoDeleteGame(db: Db, viewerId: string, rivalryId: string, gameId: string): Promise<DeleteGameResult> {
  if (!isUuid(gameId) || !isUuid(rivalryId)) return { ok: false, problem: "not-found" };
  const { rows } = await db.query<{ id: string }>(
    `update games g set deleted_at = null, deleted_by = null
       from rivalries r
      where g.id = $3 and g.rivalry_id = r.id and r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null and g.deleted_at is not null and g.deleted_by = $1 and g.reset_event_id is null
      returning g.id`,
    [viewerId, rivalryId, gameId],
  );
  return rows[0] ? { ok: true } : { ok: false, problem: "not-found" };
}
