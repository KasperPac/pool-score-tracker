import type { Db } from "./db";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { normaliseEmail } from "./validate";

export interface NewAccount {
  name: string;
  email: string;
  password: string;
}

/** Creates the player, or returns null when the email already has an account (any capitals). */
export async function createPlayer(db: Db, input: NewAccount): Promise<string | null> {
  const passwordHash = await hashPassword(input.password);
  const { rows } = await db.query<{ id: string }>(
    `insert into players (name, email, password_hash) values ($1, $2, $3)
     on conflict (lower(email)) do nothing returning id`,
    [input.name.trim(), normaliseEmail(input.email), passwordHash],
  );
  return rows[0]?.id ?? null;
}

/** Returns the player's id when email and password match. An unknown email costs the same time as a wrong password. */
export async function checkCredentials(db: Db, email: string, password: string): Promise<string | null> {
  const { rows } = await db.query<{ id: string; password_hash: string }>(
    "select id, password_hash from players where lower(email) = $1",
    [normaliseEmail(email)],
  );
  const player = rows[0];
  const matches = await verifyPassword(password, player?.password_hash ?? DUMMY_HASH);
  return player && matches ? player.id : null;
}
