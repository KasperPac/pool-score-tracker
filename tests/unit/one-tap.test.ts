import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { deleteGame, editGame, lastGameType, listLatestGames, listVenues, logGame, undoDeleteGame } from "../../lib/games.ts";
import { startRivalry } from "../../lib/rivalries.ts";
import { getBreakdown } from "../../lib/scores.ts";
import { joinByInvite } from "../../lib/rivalries.ts";
import { addPlayer } from "../helpers/pglite.ts";

// PST-1b (KAS-1724): one tap logs a game with only a winner, a type and a day; pub and "won by" are filled in afterwards, or never.
// Test script steps 20.4 to 20.13 (T2, T3, T5, T6) and the server half of 20.10 (T4).

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

const NOW = new Date("2026-12-22T10:00:00Z");
const DAY = "2026-12-22";
const tap = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", playedOn: DAY, ...over });

async function setup(name: string) {
  const alex = await addPlayer(db, name);
  const { rivalryId } = (await startRivalry(db, alex, "Eden"))!;
  return { alex, rivalryId };
}

describe("T1/T5 a game with only a winner, a type and a day is logged and counted", () => {
  it("saves with no pub and no way of winning, and counts it in the overall score", async () => {
    const { alex, rivalryId } = await setup("Tap A");
    const result = await logGame(db, alex, rivalryId, tap(), NOW);
    expect(result).toMatchObject({ ok: true, venueId: null });
    const breakdown = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(breakdown.overall).toEqual({ you: 1, rival: 0, games: 1 });
    expect(breakdown.venueNone).toEqual({ you: 1, rival: 0 });
    expect(breakdown.wonByNone).toEqual({ you: 1, rival: 0 });
    expect(breakdown.venues).toEqual([]);
    expect(breakdown.wonBy.every((way) => way.you === 0 && way.rival === 0)).toBe(true);
    const [row] = await listLatestGames(db, alex, rivalryId, "8-ball", null);
    expect(row).toMatchObject({ venueId: null, venueName: null, wonBy: null, viewerWon: true });
  });

  it("treats null, empty and missing details the same way: not recorded", async () => {
    const { alex, rivalryId } = await setup("Tap B");
    for (const extra of [{ wonBy: null, venueId: null }, { wonBy: "", venueName: "" }, { venueName: "   " }]) {
      expect((await logGame(db, alex, rivalryId, tap(extra), NOW)).ok).toBe(true);
    }
    expect((await getBreakdown(db, alex, rivalryId, "8-ball")).overall.games).toBe(3);
    expect(await listVenues(db, alex, rivalryId)).toEqual([]);
  });

  it("still refuses a way of winning from the other type, a pub that is not this rivalry's, and a pub name that is too long", async () => {
    const { alex, rivalryId } = await setup("Tap C");
    const other = await setup("Tap C2");
    const { rows } = await db.query<{ id: string }>("insert into venues (rivalry_id, name) values ($1, 'Elsewhere') returning id", [other.rivalryId]);
    for (const input of [tap({ wonBy: "sank_nine" }), tap({ venueId: rows[0].id }), tap({ venueName: "x".repeat(81) }), tap({ venueId: "nope" })]) {
      expect(await logGame(db, alex, rivalryId, input, NOW), JSON.stringify(input)).toEqual({ ok: false, problem: "invalid" });
    }
    expect((await getBreakdown(db, alex, rivalryId, "8-ball")).overall.games).toBe(0);
  });
});

describe("T5 the views add up with games that have no details", () => {
  it("20.11 by-pub and by-how-won rows plus Not recorded equal the overall score, in both types", async () => {
    const { alex, rivalryId } = await setup("Tap D");
    await logGame(db, alex, rivalryId, tap(), NOW); // H1
    await logGame(db, alex, rivalryId, tap({ winner: "rival", venueName: "The Royal" }), NOW); // H2
    await logGame(db, alex, rivalryId, tap({ venueName: "The Royal", wonBy: "clean_black" }), NOW); // H3
    await logGame(db, alex, rivalryId, tap({ gameType: "9-ball", wonBy: "sank_nine" }), NOW);
    await logGame(db, alex, rivalryId, tap({ gameType: "9-ball" }), NOW);
    for (const type of ["8-ball", "9-ball"] as const) {
      const b = await getBreakdown(db, alex, rivalryId, type);
      const sum = (rows: { you: number; rival: number }[]) => rows.reduce((n, row) => ({ you: n.you + row.you, rival: n.rival + row.rival }), { you: 0, rival: 0 });
      expect(sum([...b.venues, b.venueNone]), type).toEqual({ you: b.overall.you, rival: b.overall.rival });
      expect(sum([...b.wonBy, b.wonByNone]), type).toEqual({ you: b.overall.you, rival: b.overall.rival });
    }
    const eight = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(eight.overall).toEqual({ you: 2, rival: 1, games: 3 });
    expect(eight.venues).toMatchObject([{ name: "The Royal", you: 1, rival: 1 }]);
    expect(eight.venueNone).toEqual({ you: 1, rival: 0 });
    expect(eight.wonByNone).toEqual({ you: 1, rival: 1 });
  });
});

describe("T2/T3 details filled in afterwards", () => {
  it("20.5 adds a pub and a way of winning one at a time, without marking the game edited", async () => {
    const { alex, rivalryId } = await setup("Tap E");
    const logged = await logGame(db, alex, rivalryId, tap(), NOW);
    if (!logged.ok) throw new Error("not logged");
    const fill = (extra: Record<string, unknown>) => editGame(db, alex, rivalryId, logged.gameId, tap({ fill: true, ...extra }), NOW);
    expect((await fill({ venueName: "The Royal" })).ok).toBe(true);
    expect((await fill({ venueName: "The Royal", wonBy: "clean_black" })).ok).toBe(true);
    const [row] = await listLatestGames(db, alex, rivalryId, "8-ball", null);
    expect(row).toMatchObject({ venueName: "The Royal", wonBy: "clean_black", editedBy: null });
    const b = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(b.venueNone).toEqual({ you: 0, rival: 0 });
    expect(b.wonBy.find((way) => way.code === "clean_black")).toMatchObject({ you: 1 });
  });

  it("20.14 fill:true from the other player, or on a changed winner or date, is still marked edited", async () => {
    const alex = await addPlayer(db, "Tap Fa");
    const { rivalryId, token } = (await startRivalry(db, alex, "Eden"))!;
    const eden = await addPlayer(db, "Tap Fb");
    await joinByInvite(db, eden, token);
    const logged = await logGame(db, alex, rivalryId, tap(), NOW);
    if (!logged.ok) throw new Error("not logged");
    const shown = async () => (await listLatestGames(db, alex, rivalryId, "8-ball", null))[0];
    // the other player, flipping the winner with fill:true: marked
    expect((await editGame(db, eden, rivalryId, logged.gameId, { winner: "me", gameType: "8-ball", playedOn: DAY, venueName: "The Royal", fill: true }, NOW)).ok).toBe(true);
    expect((await shown()).editedBy).not.toBeNull();
  });

  it("20.14 the creator's fill with a changed winner is marked edited; filling an empty pub is not", async () => {
    const { alex, rivalryId } = await setup("Tap Fc");
    const logged = await logGame(db, alex, rivalryId, tap(), NOW);
    if (!logged.ok) throw new Error("not logged");
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ venueName: "The Royal", fill: true }), NOW)).ok).toBe(true);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", null))[0].editedBy).toBeNull();
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ winner: "rival", venueName: "The Royal", fill: true }), NOW)).ok).toBe(true);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", null))[0].editedBy).toBe("you");
  });

  it("20.14 F6: the creator clearing a pub with fill:true is marked edited, and the pub is gone", async () => {
    const { alex, rivalryId } = await setup("Tap Fd");
    const logged = await logGame(db, alex, rivalryId, tap({ venueName: "The Royal" }), NOW);
    if (!logged.ok) throw new Error("not logged");
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ venueName: "", fill: true }), NOW)).ok).toBe(true);
    const [row] = await listLatestGames(db, alex, rivalryId, "8-ball", null);
    expect(row).toMatchObject({ venueName: null, editedBy: "you" });
  });

  it("20.6 changing the type clears a way of winning that doesn't fit, and moves the game between the two scores", async () => {
    const { alex, rivalryId } = await setup("Tap F");
    const logged = await logGame(db, alex, rivalryId, tap({ wonBy: "clean_black" }), NOW);
    if (!logged.ok) throw new Error("not logged");
    expect(await editGame(db, alex, rivalryId, logged.gameId, tap({ gameType: "9-ball", wonBy: "clean_black", fill: true }), NOW)).toEqual({ ok: false, problem: "invalid" });
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ gameType: "9-ball", wonBy: null, fill: true }), NOW)).ok).toBe(true);
    expect((await getBreakdown(db, alex, rivalryId, "8-ball")).overall.games).toBe(0);
    expect((await getBreakdown(db, alex, rivalryId, "9-ball")).overall).toEqual({ you: 1, rival: 0, games: 1 });
  });

  it("20.6 the page opens on the type of the last game logged (8-ball for the first)", async () => {
    const { alex, rivalryId } = await setup("Tap G");
    expect(await lastGameType(db, alex, rivalryId)).toBeNull();
    await logGame(db, alex, rivalryId, tap(), NOW);
    expect(await lastGameType(db, alex, rivalryId)).toBe("8-ball");
    await logGame(db, alex, rivalryId, tap({ gameType: "9-ball" }), NOW);
    expect(await lastGameType(db, alex, rivalryId)).toBe("9-ball");
    const stranger = await addPlayer(db, "Tap G2");
    expect(await lastGameType(db, stranger, rivalryId)).toBeNull();
  });

  it("20.12 an edit can set, change and clear the pub and the way of winning, and does mark the game edited", async () => {
    const { alex, rivalryId } = await setup("Tap H");
    const logged = await logGame(db, alex, rivalryId, tap(), NOW);
    if (!logged.ok) throw new Error("not logged");
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ winner: "rival", venueName: "Kings Cue", wonBy: "other" }), NOW)).ok).toBe(true);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", null))[0]).toMatchObject({ venueName: "Kings Cue", wonBy: "other", viewerWon: false, editedBy: "you" });
    expect((await editGame(db, alex, rivalryId, logged.gameId, tap({ winner: "rival" }), NOW)).ok).toBe(true);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", null))[0]).toMatchObject({ venueId: null, wonBy: null });
  });
});

describe("T4 a retried one-tap save is never counted twice", () => {
  it("20.10 the same save key answers with the game already saved", async () => {
    const { alex, rivalryId } = await setup("Tap I");
    const saveKey = "6b0b8a40-0c77-4f0a-a5c1-0d6a5b4a9e11";
    const first = await logGame(db, alex, rivalryId, tap({ saveKey }), NOW);
    const again = await logGame(db, alex, rivalryId, tap({ saveKey }), NOW);
    expect(first.ok && again.ok && first.gameId === again.gameId).toBe(true);
    expect(again).toMatchObject({ venueId: null });
    expect((await getBreakdown(db, alex, rivalryId, "8-ball")).overall.games).toBe(1);
  });
});

describe("T6 delete and Undo work for a game with no details", () => {
  it("20.13 delete takes it out of every number and Undo brings it back as it was", async () => {
    const { alex, rivalryId } = await setup("Tap J");
    const logged = await logGame(db, alex, rivalryId, tap(), NOW);
    if (!logged.ok) throw new Error("not logged");
    expect(await deleteGame(db, alex, rivalryId, logged.gameId)).toEqual({ ok: true });
    expect((await getBreakdown(db, alex, rivalryId, "8-ball")).overall.games).toBe(0);
    expect(await undoDeleteGame(db, alex, rivalryId, logged.gameId)).toEqual({ ok: true });
    const b = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(b.overall.games).toBe(1);
    expect(b.venueNone).toEqual({ you: 1, rival: 0 });
  });
});

describe("the migration only relaxes two columns", () => {
  it("a game row may have no venue and no won_by, and a wrong won_by is still refused by the database", async () => {
    const { alex, rivalryId } = await setup("Tap K");
    const insert = (wonBy: string | null) =>
      db.query("insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, won_by, created_by) values ($1, $2, '8-ball', 1, null, $3, $4)", [rivalryId, DAY, wonBy, alex]);
    await expect(insert(null)).resolves.toBeDefined();
    await expect(insert("sank_nine")).rejects.toThrow();
  });
});
