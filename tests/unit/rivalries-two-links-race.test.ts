// Two people joining by two different links of one rivalry at the same moment. PGlite has one connection, so this
// needs a real PostgreSQL: set PST_REAL_PG_URL to an empty database (it is skipped otherwise).
import { afterAll, describe, expect, it } from "vitest";
import pg from "pg";
import { migrate } from "../../scripts/migrate.ts";
import { issueInvite, joinByInvite, lookupInvite, startRivalry } from "../../lib/rivalries.ts";
import type { Db } from "../../lib/db.ts";

const url = process.env.PST_REAL_PG_URL;

describe.skipIf(!url)("two links joined at once (real PostgreSQL)", () => {
  const pool = new pg.Pool({ connectionString: url });
  afterAll(async () => { await pool.end(); });

  it("gives the seat to one joiner and tells the other the link is used", async () => {
    await migrate(pool as unknown as Db);
    const add = async (n: string) =>
      (await pool.query<{ id: string }>("insert into players (name, email, password_hash) values ($1, $2, 'x') returning id", [n, `${n}${Date.now()}@example.test`])).rows[0].id;
    const alex = await add("Alex");
    const blair = await add("Blair");
    const casey = await add("Casey");
    const started = (await startRivalry(pool as unknown as Db, alex, "Blair"))!;
    const l1 = started.token;
    const l2 = (await issueInvite(pool as unknown as Db, alex, started.rivalryId))!;

    // Blair's statement is held open just before it commits; Casey's arrives meanwhile, then Blair's commits.
    const c1 = new pg.Client({ connectionString: url });
    const c2 = new pg.Client({ connectionString: url });
    await c1.connect();
    await c2.connect();
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    let n = 0;
    const blairDb: Db = {
      query: async <Row,>(text: string, params?: unknown[]) => {
        if (n++ === 0) {
          await c1.query("begin");
          const res = await c1.query(text, params);
          await gate;
          await c1.query("commit");
          return res as unknown as { rows: Row[] };
        }
        return (await c1.query(text, params)) as unknown as { rows: Row[] };
      },
    };
    const first = joinByInvite(blairDb, blair, l1);
    await new Promise((r) => setTimeout(r, 300));
    const second = joinByInvite(c2 as unknown as Db, casey, l2);
    await new Promise((r) => setTimeout(r, 500));
    release();
    const [r1, r2] = await Promise.all([first, second]);
    await c1.end();
    await c2.end();

    const seat = (await pool.query<{ player_2_id: string }>("select player_2_id from rivalries where id = $1", [started.rivalryId])).rows[0].player_2_id;
    const usedBy = (await pool.query<{ used_by: string }>("select used_by from invites where rivalry_id = $1", [started.rivalryId])).rows.map((r) => r.used_by);
    expect(r1).toBe(started.rivalryId);
    expect(r2).toBeNull();
    expect(seat).toBe(blair);
    expect(usedBy).toEqual([blair, blair]);
    expect(await lookupInvite(pool as unknown as Db, casey, l2)).toMatchObject({ state: "used", usedByViewer: false });
  }, 60000);
});
