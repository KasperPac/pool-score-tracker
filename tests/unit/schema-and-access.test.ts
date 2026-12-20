import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { checkCredentials, createPlayer } from "../../lib/accounts.ts";
import type { Db } from "../../lib/db.ts";
import { getRivalry, listRivalries } from "../../lib/rivalries.ts";
import { createSession, endSession, playerForSession } from "../../lib/session.ts";
import { migrate } from "../../scripts/migrate.ts";
import { addPlayer, addRivalry, testDb } from "../helpers/pglite.ts";

let db: Db;
let pg: PGlite;
beforeAll(async () => {
  ({ db, pg } = await testDb());
});

describe("migrations", () => {
  it("run once and are skipped the second time", async () => {
    expect(await migrate(db)).toEqual([]);
  });
});

describe("access: a player only reads rivalries they are in (checks 12 and 13)", () => {
  it("lists and opens only the rivalries the player is one of the two players of", async () => {
    const alex = await addPlayer(db, "Alex");
    const blair = await addPlayer(db, "Blair");
    const casey = await addPlayer(db, "Casey");
    const r1 = await addRivalry(db, alex, "Blair", blair);
    const r2 = await addRivalry(db, casey, "Dana");

    expect((await listRivalries(db, alex)).map((r) => r.id)).toEqual([r1]);
    expect((await listRivalries(db, blair)).map((r) => r.id)).toEqual([r1]);
    expect((await listRivalries(db, casey)).map((r) => r.id)).toEqual([r2]);

    expect(await getRivalry(db, alex, r1)).toMatchObject({ id: r1, rivalName: "Blair", rivalJoined: true, viewerSeat: 1 });
    expect(await getRivalry(db, blair, r1)).toMatchObject({ id: r1, viewerSeat: 2 });
    expect(await getRivalry(db, casey, r2)).toMatchObject({ rivalJoined: false, viewerSeat: 1 });
  });

  it("gives a player not in a rivalry nothing: the same answer as for a rivalry that doesn't exist", async () => {
    const alex = await addPlayer(db, "Alex2");
    const blair = await addPlayer(db, "Blair2");
    const casey = await addPlayer(db, "Casey2");
    const r1 = await addRivalry(db, alex, "Blair", blair);

    expect(await getRivalry(db, casey, r1)).toBeNull();
    expect(await listRivalries(db, casey)).toEqual([]);
    expect(await getRivalry(db, casey, "00000000-0000-4000-8000-000000000000")).toBeNull();
    expect(await getRivalry(db, alex, "not-an-id")).toBeNull();
    expect(await getRivalry(db, alex, "' or true --")).toBeNull();
  });

  it("does not let a player be their own rival", async () => {
    const alex = await addPlayer(db, "Alex3");
    await expect(addRivalry(db, alex, "Alex", alex)).rejects.toThrow();
  });
});

describe("schema", () => {
  async function rivalryWithGameParts() {
    const alex = await addPlayer(db, `Alex-${Math.random()}`);
    const rivalry = await addRivalry(db, alex, "Blair");
    return { alex, rivalry };
  }
  const addVenue = (rivalry: string, name: string) => pg.query("insert into venues (rivalry_id, name) values ($1, $2)", [rivalry, name]);

  it("keeps one venue per name in a rivalry, ignoring capitals and spacing (check 4)", async () => {
    const { rivalry } = await rivalryWithGameParts();
    await addVenue(rivalry, "The Royal");
    await expect(addVenue(rivalry, "the royal")).rejects.toThrow(/venues_name_unique/);
    await expect(addVenue(rivalry, "THE ROYAL")).rejects.toThrow(/venues_name_unique/);
    await expect(addVenue(rivalry, "  The   Royal ")).rejects.toThrow(/venues_name_unique/);
    await addVenue(rivalry, "Kings Cue");
  });

  it("lets two rivalries have a venue of the same name (check 11)", async () => {
    const a = await rivalryWithGameParts();
    const b = await rivalryWithGameParts();
    await addVenue(a.rivalry, "Corner Pocket");
    await addVenue(b.rivalry, "corner pocket");
  });

  it("holds a game's every field, and refuses a won-by that doesn't fit the game type or a venue from another rivalry", async () => {
    const a = await rivalryWithGameParts();
    const b = await rivalryWithGameParts();
    const venue = (await pg.query<{ id: string }>("insert into venues (rivalry_id, name) values ($1, 'The Royal') returning id", [a.rivalry])).rows[0].id;
    const otherVenue = (await pg.query<{ id: string }>("insert into venues (rivalry_id, name) values ($1, 'The Royal') returning id", [b.rivalry])).rows[0].id;
    const insert = (rivalry: string, type: string, wonBy: string, venueId: string, createdBy: string) =>
      pg.query(
        "insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, won_by, created_by) values ($1, '2026-12-20', $2, 1, $3, $4, $5)",
        [rivalry, type, venueId, wonBy, createdBy],
      );

    await insert(a.rivalry, "8-ball", "clean_black", venue, a.alex);
    await insert(a.rivalry, "9-ball", "three_fouls", venue, a.alex);
    await expect(insert(a.rivalry, "9-ball", "clean_black", venue, a.alex)).rejects.toThrow();
    await expect(insert(a.rivalry, "8-ball", "sank_nine", venue, a.alex)).rejects.toThrow();
    await expect(insert(a.rivalry, "10-ball", "other", venue, a.alex)).rejects.toThrow();
    await expect(insert(a.rivalry, "8-ball", "clean_black", otherVenue, a.alex)).rejects.toThrow();

    const row = (await pg.query<Record<string, unknown>>("select * from games where won_by = 'three_fouls'")).rows[0];
    expect(Object.keys(row)).toEqual(
      expect.arrayContaining(["played_on", "game_type", "winner_seat", "venue_id", "won_by", "edited_by", "edited_at", "deleted_at", "deleted_by"]),
    );
  });

  it("keeps a deleted game's row for Undo, and edits and deletes come with who did them", async () => {
    const a = await rivalryWithGameParts();
    const venue = (await pg.query<{ id: string }>("insert into venues (rivalry_id, name) values ($1, 'Bar') returning id", [a.rivalry])).rows[0].id;
    const game = (
      await pg.query<{ id: string }>(
        "insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, won_by, created_by) values ($1, '2026-12-20', '8-ball', 2, $2, 'other', $3) returning id",
        [a.rivalry, venue, a.alex],
      )
    ).rows[0].id;
    await expect(pg.query("update games set edited_by = $2 where id = $1", [game, a.alex])).rejects.toThrow();
    await pg.query("update games set edited_by = $2, edited_at = now() where id = $1", [game, a.alex]);
    await pg.query("update games set deleted_by = $2, deleted_at = now() where id = $1", [game, a.alex]);
    expect((await pg.query("select 1 from games where id = $1 and deleted_at is not null", [game])).rows).toHaveLength(1);
  });

  it("refuses an invite marked used by nobody", async () => {
    const a = await rivalryWithGameParts();
    await expect(
      pg.query("insert into invites (rivalry_id, token_hash, created_by, used_at) values ($1, 'h', $2, now())", [a.rivalry, a.alex]),
    ).rejects.toThrow();
  });
});

describe("accounts and sessions", () => {
  it("creates an account once per email, ignoring capitals", async () => {
    const first = await createPlayer(db, { name: " Sam ", email: "Sam@Example.test", password: "correct-horse" });
    expect(first).not.toBeNull();
    expect(await createPlayer(db, { name: "Other", email: "SAM@example.TEST", password: "another-pass" })).toBeNull();
    expect((await pg.query<{ name: string; email: string }>("select name, email from players where id = $1", [first])).rows[0]).toEqual({
      name: "Sam",
      email: "sam@example.test",
    });
  });

  it("signs in with the right password only, and an unknown email looks the same as a wrong password", async () => {
    const id = await createPlayer(db, { name: "Pat", email: "pat@example.test", password: "correct-horse" });
    expect(await checkCredentials(db, "pat@example.test", "correct-horse")).toBe(id);
    expect(await checkCredentials(db, " PAT@example.test ", "correct-horse")).toBe(id);
    expect(await checkCredentials(db, "pat@example.test", "wrong-password")).toBeNull();
    expect(await checkCredentials(db, "nobody@example.test", "correct-horse")).toBeNull();
  });

  it("finds the player for a live session, and not after sign-out, expiry or for a made-up token", async () => {
    const id = (await createPlayer(db, { name: "Robin", email: "robin@example.test", password: "correct-horse" })) as string;
    const { token } = await createSession(db, id);
    expect(await playerForSession(db, token)).toEqual({ id, name: "Robin", email: "robin@example.test" });
    expect(await playerForSession(db, "made-up")).toBeNull();
    expect(await playerForSession(db, undefined)).toBeNull();
    await endSession(db, token);
    expect(await playerForSession(db, token)).toBeNull();

    const expired = await createSession(db, id);
    await pg.query("update sessions set expires_at = now() - interval '1 second' where player_id = $1", [id]);
    expect(await playerForSession(db, expired.token)).toBeNull();
  });

  it("stores no password and no session token in the clear", async () => {
    const id = (await createPlayer(db, { name: "Quinn", email: "quinn@example.test", password: "plain-secret-1" })) as string;
    const { token } = await createSession(db, id);
    const everything = JSON.stringify([
      (await pg.query("select * from players where id = $1", [id])).rows,
      (await pg.query("select * from sessions where player_id = $1", [id])).rows,
    ]);
    expect(everything).not.toContain("plain-secret-1");
    expect(everything).not.toContain(token);
  });
});
