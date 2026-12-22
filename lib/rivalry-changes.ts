import type { Db } from "./db";
import { dayName } from "./dates";
import { isGameType, type GameType } from "./game-options";
import { isUuid } from "./validate";

// PST-1c: type a score, reset a rivalry, delete a rivalry, and Undo of each. Like every function that reads or writes
// rivalry data, each takes the viewer's id and answers "not-found" for a rivalry the viewer isn't one of the two players
// of (or that doesn't exist, or is deleted): the cases look the same, on purpose.
//
// How Undo is kept: nothing is really removed. A delete sets rivalries.deleted_at; a reset marks the games
// deleted (with the reset's event id) and moves the typed scores into the event; a typed score keeps the one it
// replaced in the event. Undo reverses exactly that event, for the player who made it, and only while it is the
// rivalry's latest change (a later change by either player would otherwise be overwritten).
// Every change is one SQL statement, so it happens whole or not at all.

export const SCORE_MAX = 999;

export type ChangeProblem = "not-found" | "invalid";
export type ChangeResult = { ok: true; eventId: string } | { ok: false; problem: ChangeProblem };
export type UndoResult = { ok: true } | { ok: false; problem: "not-found" };

/** A typed score's number: a whole number from 0 to 999, as a number or as digits only; null for anything else. */
export function parseScoreNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isInteger(value) && value >= 0 && value <= SCORE_MAX ? value : null;
  if (typeof value === "string" && /^\d{1,3}$/.test(value.trim())) return Number(value.trim());
  return null;
}

function checkKey(saveKey: unknown): { ok: true; key: string | null } | { ok: false } {
  if (saveKey === undefined || saveKey === null) return { ok: true, key: null };
  return typeof saveKey === "string" && isUuid(saveKey) ? { ok: true, key: saveKey } : { ok: false };
}

/** A repeat of a save key this player already used for this rivalry answers with that change and does nothing more. */
async function earlierChange(db: Db, viewerId: string, rivalryId: string, key: string | null): Promise<ChangeResult | null> {
  if (!key) return null;
  const { rows } = await db.query<{ id: string; rivalry_id: string }>(`select id, rivalry_id from rivalry_events where by_player = $1 and save_key = $2`, [viewerId, key]);
  if (!rows[0]) return null;
  return rows[0].rivalry_id === rivalryId ? { ok: true, eventId: rows[0].id } : { ok: false, problem: "invalid" };
}

const VISIBLE_LIVE = `(r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null`;

/**
 * Types the score of one game type, from the viewer's side ("you" first). The games stay as logged: the difference
 * is kept as an adjustment, so the score is the counted games plus it, and later games and deletes move it from there.
 */
export async function setTypedScore(
  db: Db,
  viewerId: string,
  rivalryId: string,
  input: { gameType: unknown; you: unknown; rival: unknown; saveKey?: unknown },
): Promise<ChangeResult> {
  if (!isUuid(rivalryId)) return { ok: false, problem: "not-found" };
  const key = checkKey(input.saveKey);
  const you = parseScoreNumber(input.you);
  const rival = parseScoreNumber(input.rival);
  // Who is asking comes first: a stranger never learns whether the numbers were fine.
  const { rows: seen } = await db.query(`select 1 from rivalries r where r.id = $2 and ${VISIBLE_LIVE}`, [viewerId, rivalryId]);
  if (seen.length === 0) return { ok: false, problem: "not-found" };
  if (!key.ok || you === null || rival === null || !isGameType(input.gameType)) return { ok: false, problem: "invalid" };

  const again = await earlierChange(db, viewerId, rivalryId, key.key);
  if (again) return again;

  const type: GameType = input.gameType;
  const { rows } = await db.query<{ id: string }>(
    `with r as (
       select r.id, case when r.player_1_id = $1 then 1 else 2 end as seat from rivalries r where r.id = $2 and ${VISIBLE_LIVE} for update
     ),
     prev as (
       select coalesce(jsonb_object_agg(game_type, jsonb_build_array(seat1, seat2)), '{}'::jsonb) as p
         from score_adjustments where rivalry_id in (select id from r) and game_type = $3
     ),
     counted as (
       select count(*) filter (where winner_seat = 1) as c1, count(*) filter (where winner_seat = 2) as c2
         from games where rivalry_id in (select id from r) and game_type = $3 and deleted_at is null
     ),
     mine as (
       select r.id, (case when r.seat = 1 then $4::int else $5::int end) as s1, (case when r.seat = 1 then $5::int else $4::int end) as s2 from r
     ),
     ev as (
       insert into rivalry_events (rivalry_id, kind, game_type, seat1, seat2, prev_adjustments, by_player, save_key)
       select mine.id, 'set_score', $3, mine.s1, mine.s2, prev.p, $1, $6::uuid from mine, prev
       on conflict (by_player, save_key) where save_key is not null do nothing
       returning id
     ),
     adj as (
       insert into score_adjustments (rivalry_id, game_type, seat1, seat2)
       select mine.id, $3, mine.s1 - counted.c1, mine.s2 - counted.c2 from mine, counted, ev
       on conflict (rivalry_id, game_type) do update set seat1 = excluded.seat1, seat2 = excluded.seat2, updated_at = now()
       returning 1
     )
     select id from ev`,
    [viewerId, rivalryId, type, you, rival, key.key],
  );
  if (rows[0]) return { ok: true, eventId: rows[0].id };
  return (await earlierChange(db, viewerId, rivalryId, key.key)) ?? { ok: false, problem: "not-found" };
}

/**
 * Both game types back to 0–0: every game and typed score is taken off, the players, the pubs and the invite state stay.
 * The games keep their rows (deleted by this reset) so Undo can bring them back with all their details.
 */
export async function resetRivalry(db: Db, viewerId: string, rivalryId: string, input: { saveKey?: unknown } = {}): Promise<ChangeResult> {
  if (!isUuid(rivalryId)) return { ok: false, problem: "not-found" };
  const { rows: seen } = await db.query(`select 1 from rivalries r where r.id = $2 and ${VISIBLE_LIVE}`, [viewerId, rivalryId]);
  if (seen.length === 0) return { ok: false, problem: "not-found" };
  const key = checkKey(input.saveKey);
  if (!key.ok) return { ok: false, problem: "invalid" };
  const again = await earlierChange(db, viewerId, rivalryId, key.key);
  if (again) return again;

  const { rows } = await db.query<{ id: string }>(
    `with r as (select r.id from rivalries r where r.id = $2 and ${VISIBLE_LIVE} for update),
     prev as (
       select coalesce(jsonb_object_agg(game_type, jsonb_build_array(seat1, seat2)), '{}'::jsonb) as p
         from score_adjustments where rivalry_id in (select id from r)
     ),
     ev as (
       insert into rivalry_events (rivalry_id, kind, prev_adjustments, by_player, save_key)
       select r.id, 'reset', prev.p, $1, $3::uuid from r, prev
       on conflict (by_player, save_key) where save_key is not null do nothing
       returning id, rivalry_id
     ),
     g as (
       update games set deleted_at = now(), deleted_by = $1, reset_event_id = ev.id
         from ev where games.rivalry_id = ev.rivalry_id and games.deleted_at is null returning games.id
     ),
     a as (delete from score_adjustments using ev where score_adjustments.rivalry_id = ev.rivalry_id returning 1)
     select id from ev`,
    [viewerId, rivalryId, key.key],
  );
  if (rows[0]) return { ok: true, eventId: rows[0].id };
  return (await earlierChange(db, viewerId, rivalryId, key.key)) ?? { ok: false, problem: "not-found" };
}

/** Deletes the rivalry for both players. The row stays (deleted_at) so Undo can bring it back; every read skips it, so it is "not found" to everyone. */
export async function deleteRivalry(db: Db, viewerId: string, rivalryId: string, input: { saveKey?: unknown } = {}): Promise<ChangeResult> {
  if (!isUuid(rivalryId)) return { ok: false, problem: "not-found" };
  const key = checkKey(input.saveKey);
  // A retry of a delete whose answer was lost comes after the rivalry is already gone, so the repeat is recognised first (the key is this player's own).
  const again = key.ok ? await earlierChange(db, viewerId, rivalryId, key.key) : null;
  if (again?.ok) return again;
  const { rows: seen } = await db.query(`select 1 from rivalries r where r.id = $2 and ${VISIBLE_LIVE}`, [viewerId, rivalryId]);
  if (seen.length === 0) return { ok: false, problem: "not-found" };
  if (!key.ok || again) return { ok: false, problem: "invalid" };

  const { rows } = await db.query<{ id: string }>(
    `with r as (select r.id from rivalries r where r.id = $2 and ${VISIBLE_LIVE} for update),
     ev as (
       insert into rivalry_events (rivalry_id, kind, by_player, save_key)
       select r.id, 'delete', $1, $3::uuid from r
       on conflict (by_player, save_key) where save_key is not null do nothing
       returning id, rivalry_id
     ),
     d as (update rivalries set deleted_at = now(), deleted_by = $1 from ev where rivalries.id = ev.rivalry_id returning rivalries.id)
     select id from ev`,
    [viewerId, rivalryId, key.key],
  );
  if (rows[0]) return { ok: true, eventId: rows[0].id };
  return (await earlierChange(db, viewerId, rivalryId, key.key)) ?? { ok: false, problem: "not-found" };
}

/**
 * Undoes one change (typed score, reset or delete), exactly, for the player who made it. Not found for anyone else, for
 * a change already undone, for one made more than 30 seconds ago (the bar offers 8; the rest is slack for a slow
 * connection), and for one that is no longer the rivalry's latest (the other player changed something since).
 */
export async function undoRivalryChange(db: Db, viewerId: string, rivalryId: string, eventId: string): Promise<UndoResult> {
  if (!isUuid(rivalryId) || !isUuid(eventId)) return { ok: false, problem: "not-found" };
  const { rows } = await db.query<{ id: string }>(
    `with ev as (
       update rivalry_events e set undone_at = now()
         from rivalries r
        where e.id = $3 and e.rivalry_id = $2 and r.id = e.rivalry_id and e.by_player = $1 and e.undone_at is null
          and e.at > now() - interval '30 seconds'
          and (r.player_1_id = $1 or r.player_2_id = $1)
          and ((e.kind = 'delete') = (r.deleted_at is not null))
          and not exists (select 1 from rivalry_events l where l.rivalry_id = e.rivalry_id and l.undone_at is null and l.seq > e.seq)
        returning e.id, e.kind, e.rivalry_id, e.game_type, e.prev_adjustments
     ),
     d as (update rivalries r set deleted_at = null, deleted_by = null from ev where ev.kind = 'delete' and r.id = ev.rivalry_id returning r.id),
     g as (
       update games set deleted_at = null, deleted_by = null, reset_event_id = null
         from ev where ev.kind = 'reset' and games.reset_event_id = ev.id returning games.id
     ),
     rm as (
       delete from score_adjustments a using ev
        where ev.kind in ('reset', 'set_score') and a.rivalry_id = ev.rivalry_id and (ev.kind = 'reset' or a.game_type = ev.game_type)
          and not (ev.prev_adjustments ? a.game_type) returning 1
     ),
     ins as (
       insert into score_adjustments (rivalry_id, game_type, seat1, seat2)
       select ev.rivalry_id, p.key, (p.value ->> 0)::int, (p.value ->> 1)::int from ev, jsonb_each(ev.prev_adjustments) p
        where ev.kind in ('reset', 'set_score')
       on conflict (rivalry_id, game_type) do update set seat1 = excluded.seat1, seat2 = excluded.seat2, updated_at = now()
       returning 1
     )
     select id from ev`,
    [viewerId, rivalryId, eventId],
  );
  return rows[0] ? { ok: true } : { ok: false, problem: "not-found" };
}

export interface RivalryActivity {
  /** Set while the rivalry is deleted: who did it ("you" or the rival's name) and when. */
  deleted: { by: string; byYou: boolean; at: string } | null;
  /** The rivalry's latest change that hasn't been undone, for the rival's live view; null when none. */
  latest:
    | { id: string; kind: "set_score"; gameType: GameType; you: number; rival: number; by: string; byYou: boolean; at: string }
    | { id: string; kind: "reset"; by: string; byYou: boolean; at: string }
    | null;
  /**
   * For each game type, the typed score or reset that is the latest change to that type's score, for the "Score set
   * to … by …" line. Null once a game of that type is logged after it, and when there is none.
   */
  changes: Record<GameType, ScoreChange | null>;
}

export type ScoreChange =
  | { id: string; kind: "set_score"; you: number; rival: number; by: string; byYou: boolean; at: string }
  | { id: string; kind: "reset"; by: string; byYou: boolean; at: string };

interface ActivityRow {
  id: string;
  kind: "set_score" | "reset" | "delete";
  game_type: GameType | null;
  seat1: number | null;
  seat2: number | null;
  at: string;
  at_full: string;
  by_you: boolean;
  by_name: string;
  viewer_seat: 1 | 2;
  deleted_at: string | null;
}

/**
 * What changed in the rivalry, from the viewer's side, for the live refresh: the latest typed score or reset, and
 * whether the rivalry has been deleted (and by whom). Null unless the viewer is one of the two players, so a stranger
 * gets the same answer as for a rivalry that doesn't exist. A deleted rivalry is still visible here to its two players
 * only, so the rival with the page open can be told; every page and every other request treats it as not found.
 */
export async function getRivalryActivity(db: Db, viewerId: string, rivalryId: string): Promise<RivalryActivity | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query<ActivityRow>(
    `select e.id, e.kind, e.game_type, e.seat1, e.seat2, to_char(e.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as at,
            to_char(e.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at_full,
            (e.by_player = $1) as by_you, case when e.by_player = $1 then 'you' else coalesce(bp.name, r.rival_name) end as by_name,
            case when r.player_1_id = $1 then 1 else 2 end as viewer_seat,
            to_char(r.deleted_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as deleted_at
       from rivalries r
       left join rivalry_events e on e.rivalry_id = r.id and e.undone_at is null
       left join players bp on bp.id = e.by_player
      where r.id = $2 and (r.player_1_id = $1 or r.player_2_id = $1)
      order by e.seq desc nulls last`,
    [viewerId, rivalryId],
  );
  if (rows.length === 0) return null;
  const view = (row: ActivityRow) => ({ by: row.by_name, byYou: row.by_you, at: row.at });
  const gone = rows[0].deleted_at ? rows.find((row) => row.kind === "delete") : undefined;
  // A deleted rivalry tells its former players only who deleted it and when: no last score, names or dates.
  if (gone) return { deleted: view(gone), latest: null, changes: { "8-ball": null, "9-ball": null } };
  const last = rows.find((row) => row.kind === "set_score" || row.kind === "reset");
  let latest: RivalryActivity["latest"] = null;
  if (last?.kind === "reset") latest = { id: last.id, kind: "reset", ...view(last) };
  else if (last?.kind === "set_score" && last.game_type) {
    const mine = last.viewer_seat === 1;
    latest = { id: last.id, kind: "set_score", gameType: last.game_type, you: (mine ? last.seat1 : last.seat2) ?? 0, rival: (mine ? last.seat2 : last.seat1) ?? 0, ...view(last) };
  }
  const { rows: later } = await db.query<{ game_type: GameType; at: string }>(
    `select g.game_type, to_char(max(g.created_at) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at from games g where g.rivalry_id = $1 and g.deleted_at is null group by g.game_type`,
    [rivalryId],
  );
  const changes: RivalryActivity["changes"] = { "8-ball": null, "9-ball": null };
  for (const type of ["8-ball", "9-ball"] as const) {
    // A reset covers both types; a typed score only its own. The newest of them is the one that counts.
    const row = rows.find((entry) => entry.kind === "reset" || (entry.kind === "set_score" && entry.game_type === type));
    if (!row) continue;
    const gameAfter = later.find((entry) => entry.game_type === type);
    if (gameAfter && gameAfter.at > row.at_full) continue;
    const mine = row.viewer_seat === 1;
    changes[type] = row.kind === "reset" ? { id: row.id, kind: "reset", ...view(row) } : { id: row.id, kind: "set_score", you: (mine ? row.seat1 : row.seat2) ?? 0, rival: (mine ? row.seat2 : row.seat1) ?? 0, ...view(row) };
  }
  return { deleted: null, latest, changes };
}

/** What the rivalry page was drawn from, in one string: the page checks it against the server's now and reloads its data when they differ. */
export function activitySignature(activity: RivalryActivity): string {
  return [activity.latest?.id ?? "-", activity.changes["8-ball"]?.id ?? "-", activity.changes["9-ball"]?.id ?? "-", activity.deleted ? "deleted" : "-"].join("|");
}

/** "Score set to 30–24 by you today", "Reset to 0–0 by Sam on Tue 22 Dec": the viewer's number comes first. `today` and the change's day are UTC days. */
export function changedLine(change: ScoreChange, today: string): string {
  const day = change.at.slice(0, 10);
  const when = day === today ? "today" : `on ${dayName(day)}`;
  const who = change.byYou ? "you" : change.by;
  return change.kind === "reset" ? `Reset to 0–0 by ${who} ${when}` : `Score set to ${change.you}–${change.rival} by ${who} ${when}`;
}

/** One line of the reset / delete confirmation for a game type, or null when that type has nothing to lose. One game reads "the one 9-ball game"; a typed score with no games leaves "and its 0 games" out. */
export function confirmationItem(kind: "reset" | "delete", type: GameType, score: { you: number; rival: number; games: number }): string | null {
  const numbers = `${score.you}–${score.rival}`;
  if (kind === "reset") {
    if (score.games === 0) return null;
    return score.games === 1 ? `The one ${type} game (${numbers})` : `All ${score.games} ${type} games (${numbers})`;
  }
  if (score.games === 0 && score.you + score.rival === 0) return null;
  if (score.games === 0) return `The ${type} score, ${numbers}`;
  return `The ${type} score, ${numbers}, and its ${score.games === 1 ? "one game" : `${score.games} games`}`;
}
