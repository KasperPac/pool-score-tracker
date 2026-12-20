import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db";

export const SESSION_COOKIE = "pst_session";
export const SESSION_DAYS = 30;

export interface Player {
  id: string;
  name: string;
  email: string;
}

/** Only this hash is stored, so a copy of the database can't be used to sign in. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(db: Db, playerId: string): Promise<{ token: string; expires: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.query("insert into sessions (token_hash, player_id, expires_at) values ($1, $2, $3)", [hashToken(token), playerId, expires]);
  return { token, expires };
}

export async function playerForSession(db: Db, token: string | undefined): Promise<Player | null> {
  if (!token) return null;
  const { rows } = await db.query<Player>(
    `select p.id, p.name, p.email
       from sessions s join players p on p.id = s.player_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function endSession(db: Db, token: string | undefined): Promise<void> {
  if (!token) return;
  await db.query("delete from sessions where token_hash = $1", [hashToken(token)]);
}
