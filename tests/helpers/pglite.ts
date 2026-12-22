import { PGlite } from "@electric-sql/pglite";
import type { Db } from "../../lib/db.ts";
import { migrate } from "../../scripts/migrate.ts";

/** An in-process Postgres (PGlite) with every migration applied, behind the app's own Db interface. */
export async function testDb(): Promise<{ db: Db; pg: PGlite }> {
  const pg = new PGlite();
  const db: Db = {
    async query<Row>(text: string, params?: unknown[]) {
      if (params) return { rows: (await pg.query<Row>(text, params)).rows };
      // No parameters: the text may hold several statements (the migrations do).
      const results = await pg.exec(text);
      return { rows: (results.at(-1)?.rows ?? []) as Row[] };
    },
  };
  await migrate(db);
  return { db, pg };
}

export async function addPlayer(db: Db, name: string, email = `${name.toLowerCase()}@example.test`): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "insert into players (name, email, password_hash) values ($1, $2, 'x') returning id",
    [name, email],
  );
  return rows[0].id;
}

export async function addRivalry(db: Db, starterId: string, rivalName: string, joinedId: string | null = null): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "insert into rivalries (player_1_id, player_2_id, rival_name) values ($1, $2, $3) returning id",
    [starterId, joinedId, rivalName],
  );
  return rows[0].id;
}
