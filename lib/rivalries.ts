import { randomBytes } from "node:crypto";
import type { Db } from "./db";
import { hashToken } from "./session";
import { isUuid, NAME_MAX } from "./validate";

export interface Rivalry {
  id: string;
  rivalName: string;
  rivalJoined: boolean;
  /** 1 when the viewer started the rivalry (red mark), 2 when the viewer joined it (yellow). */
  viewerSeat: 1 | 2;
}

interface RivalryRow {
  id: string;
  rival_name: string;
  player_2_id: string | null;
  viewer_seat: 1 | 2;
}

// The access rule for rivalries: a player is one of the two players, or the rivalry doesn't exist for them.
// Every read of rivalry data goes through a function here that takes the viewer's id; later parts
// (games, venues, scores) add their queries to this file and keep the same shape.
const VISIBLE = `(r.player_1_id = $1 or r.player_2_id = $1) and r.deleted_at is null`;
// The rival is shown by their own account name once they have joined; until then, by the name typed when the rivalry was started.
const COLUMNS = `r.id, r.player_2_id, case when r.player_1_id = $1 then 1 else 2 end as viewer_seat,
  case when r.player_1_id = $1 then coalesce(p2.name, r.rival_name) else p1.name end as rival_name`;
const FROM = `rivalries r join players p1 on p1.id = r.player_1_id left join players p2 on p2.id = r.player_2_id`;

function toRivalry(row: RivalryRow): Rivalry {
  return { id: row.id, rivalName: row.rival_name, rivalJoined: row.player_2_id !== null, viewerSeat: row.viewer_seat };
}

/** Wins in the viewer's own words: yours first. Null when there are no games of that type. */
export interface ListScore {
  you: number;
  rival: number;
}

export interface RivalryListItem extends Rivalry {
  eight: ListScore | null;
  nine: ListScore | null;
  /** PST-1c: the rivalry has been reset (and the reset not undone), so its empty score reads 0–0 rather than saying nothing. */
  reset: boolean;
}

interface ListRow extends RivalryRow {
  was_reset: boolean;
  e_you: string;
  e_rival: string;
  n_you: string;
  n_rival: string;
}

const pair = (you: string, rival: string): ListScore | null => (Number(you) + Number(rival) > 0 ? { you: Number(you), rival: Number(rival) } : null);

/** The viewer's rivalries with each one's 8-ball and 9-ball score, counted in the same query (no per-row request). */
export async function listRivalries(db: Db, viewerId: string): Promise<RivalryListItem[]> {
  const mine = `case when r.player_1_id = $1 then 1 else 2 end`;
  // Counted games plus any typed score (PST-1c), never below 0.
  const count = (type: string, mineWon: boolean) =>
    `greatest(0, (select count(*) from games g where g.rivalry_id = r.id and g.deleted_at is null and g.game_type = '${type}' and g.winner_seat ${mineWon ? "=" : "<>"} ${mine})
       + coalesce((select case when ${mineWon ? "" : "not "}(${mine} = 1) then a.seat1 else a.seat2 end from score_adjustments a where a.rivalry_id = r.id and a.game_type = '${type}'), 0))`;
  const { rows } = await db.query<ListRow>(
    `select ${COLUMNS},
            ${count("8-ball", true)} as e_you, ${count("8-ball", false)} as e_rival,
            ${count("9-ball", true)} as n_you, ${count("9-ball", false)} as n_rival,
            exists (select 1 from rivalry_events e where e.rivalry_id = r.id and e.kind = 'reset' and e.undone_at is null) as was_reset
       from ${FROM} where ${VISIBLE} order by r.created_at desc`,
    [viewerId],
  );
  return rows.map((row) => ({ ...toRivalry(row), eight: pair(row.e_you, row.e_rival), nine: pair(row.n_you, row.n_rival), reset: row.was_reset }));
}

/** "14–11 in 8-ball · 3–5 in 9-ball"; the 9-ball part only when there are 9-ball games; null with no games at all. */
export function scoreLine(item: { eight: ListScore | null; nine: ListScore | null; reset?: boolean }): string | null {
  const parts: string[] = [];
  const nine = item.nine ? `${item.nine.you}–${item.nine.rival} in 9-ball` : null;
  if (item.eight) parts.push(`${item.eight.you}–${item.eight.rival} in 8-ball`);
  else if (nine) parts.push("0–0 in 8-ball");
  if (nine) parts.push(nine);
  if (parts.length === 0 && item.reset) return "0–0 in 8-ball";
  return parts.length ? parts.join(" · ") : null;
}

/** Null when the rivalry doesn't exist or the viewer isn't in it: the two cases look the same, on purpose. */
export async function getRivalry(db: Db, viewerId: string, rivalryId: string): Promise<Rivalry | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query<RivalryRow>(
    `select ${COLUMNS} from ${FROM} where r.id = $2 and ${VISIBLE}`,
    [viewerId, rivalryId],
  );
  return rows[0] ? toRivalry(rows[0]) : null;
}

/** The typed rival's name, trimmed and with runs of spaces made one; null when empty or too long. */
export function cleanRivalName(value: string): string | null {
  const name = value.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= NAME_MAX ? name : null;
}

function newToken(): string {
  return randomBytes(16).toString("base64url");
}

/**
 * Makes a new invite for the rivalry and returns its link secret. Only a hash is stored, so a link can't be
 * read back later: opening the invite page again makes another link, and every link already sent keeps working
 * until the rival joins (then joinByInvite marks the rest used).
 * Null unless the viewer started the rivalry and the rival hasn't joined.
 */
export async function issueInvite(db: Db, viewerId: string, rivalryId: string): Promise<string | null> {
  if (!isUuid(rivalryId)) return null;
  const { rows } = await db.query(
    `select 1 from rivalries where id = $2 and player_1_id = $1 and player_2_id is null and deleted_at is null`,
    [viewerId, rivalryId],
  );
  if (rows.length === 0) return null;
  const token = newToken();
  await db.query(`insert into invites (rivalry_id, token_hash, created_by) values ($1, $2, $3)`, [rivalryId, hashToken(token), viewerId]);
  return token;
}

/** True when this link secret is the live (unused) invite of a rivalry the viewer started. */
export async function isLiveInviteOf(db: Db, viewerId: string, rivalryId: string, token: string): Promise<boolean> {
  if (!isUuid(rivalryId)) return false;
  const { rows } = await db.query(
    `select 1 from invites i join rivalries r on r.id = i.rivalry_id
      where i.token_hash = $1 and i.rivalry_id = $2 and i.used_by is null and r.player_1_id = $3 and r.player_2_id is null and r.deleted_at is null`,
    [hashToken(token), rivalryId, viewerId],
  );
  return rows.length > 0;
}

export async function startRivalry(db: Db, viewerId: string, rivalName: string): Promise<{ rivalryId: string; token: string } | null> {
  const name = cleanRivalName(rivalName);
  if (!name) return null;
  const { rows } = await db.query<{ id: string }>(
    `insert into rivalries (player_1_id, rival_name) values ($1, $2) returning id`,
    [viewerId, name],
  );
  const token = await issueInvite(db, viewerId, rows[0].id);
  return token ? { rivalryId: rows[0].id, token } : null;
}

export type InviteLookup =
  | { state: "unknown" }
  | { state: "used"; rivalryId: string; usedByViewer: boolean }
  | { state: "open"; rivalryId: string; inviterId: string; inviterName: string };

/** What a link secret leads to. Nothing about the rivalry beyond the inviter's name, and only while the invite is unused. */
export async function lookupInvite(db: Db, viewerId: string | null, token: string): Promise<InviteLookup> {
  if (token.length < 8 || token.length > 64) return { state: "unknown" };
  const { rows } = await db.query<{ rivalry_id: string; used_by: string | null; inviter_id: string; inviter_name: string }>(
    `select i.rivalry_id, i.used_by, p.id as inviter_id, p.name as inviter_name
       from invites i join rivalries r on r.id = i.rivalry_id join players p on p.id = r.player_1_id
      where i.token_hash = $1 and r.deleted_at is null`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return { state: "unknown" };
  if (row.used_by) return { state: "used", rivalryId: row.rivalry_id, usedByViewer: viewerId !== null && row.used_by === viewerId };
  return { state: "open", rivalryId: row.rivalry_id, inviterId: row.inviter_id, inviterName: row.inviter_name };
}

/**
 * Joins the viewer to the invite's rivalry as the second player. One statement: it first locks the rivalry row
 * (only while the seat is empty and the invite unused), then takes the seat and marks every open link of that
 * rivalry used. Two people joining by two different links at once both queue on the rivalry lock; PostgreSQL
 * re-checks the empty seat once the first commits, so the second gets nothing.
 * Returns the rivalry id, or null when nothing changed (used, unknown, or the viewer started it).
 */
export async function joinByInvite(db: Db, viewerId: string, token: string): Promise<string | null> {
  const { rows } = await db.query<{ id: string }>(
    `with locked as (
       select r.id from invites i join rivalries r on r.id = i.rivalry_id
        where i.token_hash = $1 and i.used_by is null and r.player_2_id is null and r.player_1_id <> $2 and r.deleted_at is null
          for update of r
     ),
     claimed as (
       update invites set used_by = $2, used_at = now()
        where used_by is null and rivalry_id in (select id from locked)
        returning rivalry_id
     )
     update rivalries r set player_2_id = $2 from locked where r.id = locked.id
       and exists (select 1 from claimed) returning r.id`,
    [hashToken(token), viewerId],
  );
  return rows[0]?.id ?? null;
}
