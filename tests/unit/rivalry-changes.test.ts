import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { deleteGame, getScore, listLatestGames, logGame, undoDeleteGame } from "../../lib/games.ts";
import { getRivalry, joinByInvite, listRivalries, lookupInvite, startRivalry } from "../../lib/rivalries.ts";
import { activitySignature, changedLine, deleteRivalry, getRivalryActivity, parseScoreNumber, resetRivalry, setTypedScore, undoRivalryChange } from "../../lib/rivalry-changes.ts";
import { getBreakdown } from "../../lib/scores.ts";
import { addPlayer } from "../helpers/pglite.ts";

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

const NOW = new Date("2026-12-21T10:00:00Z");
const game = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: "2026-12-21", ...over });
const key = () => crypto.randomUUID();

async function pair(label: string) {
  const alex = await addPlayer(db, `Alex ${label}`);
  const blair = await addPlayer(db, `Blair ${label}`);
  const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;
  await joinByInvite(db, blair, token);
  return { alex, blair, rivalryId, token };
}

describe("typed score (checks 1, 2, 3, 4, 5, 6)", () => {
  it("accepts only whole numbers 0 to 999", () => {
    expect([0, 12, 999, "7", " 42 "].map(parseScoreNumber)).toEqual([0, 12, 999, 7, 42]);
    expect([-1, 1000, 1.5, "", " ", "a", "-3", "2.5", "1e2", null, undefined, NaN, {}].map(parseScoreNumber)).toEqual(Array(13).fill(null));
  });

  it("stores 12–9 as an adjustment: games stay, score = games + typed, and the other type is untouched", async () => {
    const { alex, blair, rivalryId } = await pair("T1");
    await logGame(db, alex, rivalryId, game(), NOW);
    await logGame(db, blair, rivalryId, game({ winner: "me" }), NOW);
    await logGame(db, alex, rivalryId, game({ gameType: "9-ball", wonBy: "sank_nine" }), NOW);

    expect((await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 12, rival: 9 })).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 12, rival: 9, games: 2 });
    expect(await getScore(db, blair, rivalryId, "8-ball")).toEqual({ you: 9, rival: 12, games: 2 });
    expect(await getScore(db, alex, rivalryId, "9-ball")).toEqual({ you: 1, rival: 0, games: 1 });
    expect(await listLatestGames(db, alex, rivalryId, "8-ball", null)).toHaveLength(2);

    const breakdown = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(breakdown.overall).toEqual({ you: 12, rival: 9, games: 2 });
    expect(breakdown.typedIn).toEqual({ you: 11, rival: 8 });
    // Every view adds up: pub rows + not recorded + typed in = the score.
    const byPub = breakdown.venues.reduce((n, v) => n + v.you, 0) + breakdown.venueNone.you + breakdown.typedIn.you;
    const byWay = breakdown.wonBy.reduce((n, w) => n + w.you, 0) + breakdown.wonByNone.you + breakdown.typedIn.you;
    expect([byPub, byWay]).toEqual([12, 12]);
    expect((await getBreakdown(db, blair, rivalryId, "8-ball")).typedIn).toEqual({ you: 8, rival: 11 });

    const list = await listRivalries(db, alex);
    expect(list.find((r) => r.id === rivalryId)).toMatchObject({ eight: { you: 12, rival: 9 }, nine: { you: 1, rival: 0 } });
  });

  it("4.x: a later game adds one; deleting an earlier game takes one off; Undo of that delete brings it back", async () => {
    const { alex, blair, rivalryId } = await pair("T2");
    const first = await logGame(db, alex, rivalryId, game(), NOW);
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 12, rival: 9 });
    await logGame(db, alex, rivalryId, game(), NOW);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 13, rival: 9 });
    if (!first.ok) throw new Error("setup");
    await deleteGame(db, blair, rivalryId, first.gameId);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 12, rival: 9 });
    await undoDeleteGame(db, blair, rivalryId, first.gameId);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 13, rival: 9 });
  });

  it("5.x: a typed score lower than the games logged shows a minus in Typed in, and the totals still add up", async () => {
    const { alex, rivalryId } = await pair("T3");
    for (let i = 0; i < 4; i += 1) await logGame(db, alex, rivalryId, game(), NOW);
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 2, rival: 0 });
    const breakdown = await getBreakdown(db, alex, rivalryId, "8-ball");
    expect(breakdown.typedIn).toEqual({ you: -2, rival: 0 });
    expect(breakdown.overall).toMatchObject({ you: 2, rival: 0 });
    expect(breakdown.venues[0].you + breakdown.typedIn.you).toBe(2);
  });

  it("2.x: a bad number or type changes nothing and says invalid", async () => {
    const { alex, rivalryId } = await pair("T4");
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 3, rival: 4 });
    for (const bad of [{ you: -1, rival: 2 }, { you: 1000, rival: 2 }, { you: 1.5, rival: 2 }, { you: "", rival: 2 }, { you: "x", rival: 2 }, { you: 1, rival: undefined }]) {
      expect(await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", ...bad })).toEqual({ ok: false, problem: "invalid" });
    }
    expect(await setTypedScore(db, alex, rivalryId, { gameType: "10-ball", you: 1, rival: 2 })).toEqual({ ok: false, problem: "invalid" });
    expect(await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 1, rival: 2, saveKey: "nope" })).toEqual({ ok: false, problem: "invalid" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 3, rival: 4 });
  });

  it("6.x: Undo is refused once the change is more than 30 seconds old, for a typed score, a reset and a delete", async () => {
    const { alex, rivalryId } = await pair("T5-late");
    const set = await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 12, rival: 9 });
    const reset = await resetRivalry(db, alex, rivalryId);
    if (!set.ok || !reset.ok) throw new Error("setup");
    await db.query("update rivalry_events set at = now() - interval '31 seconds' where id = $1", [reset.eventId]);
    expect(await undoRivalryChange(db, alex, rivalryId, reset.eventId)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 0, rival: 0 });
    await db.query("update rivalry_events set at = now() - interval '29 seconds' where id = $1", [reset.eventId]);
    expect(await undoRivalryChange(db, alex, rivalryId, reset.eventId)).toEqual({ ok: true });
    await db.query("update rivalry_events set at = now() - interval '5 minutes' where id = $1", [set.eventId]);
    expect(await undoRivalryChange(db, alex, rivalryId, set.eventId)).toEqual({ ok: false, problem: "not-found" });
    const del = await deleteRivalry(db, alex, rivalryId);
    if (!del.ok) throw new Error("setup");
    await db.query("update rivalry_events set at = now() - interval '5 minutes' where id = $1", [del.eventId]);
    expect(await undoRivalryChange(db, alex, rivalryId, del.eventId)).toEqual({ ok: false, problem: "not-found" });
  });

  it("6.x: Undo puts the score and breakdown back exactly, only for the player who did it, and only once", async () => {
    const { alex, blair, rivalryId } = await pair("T5");
    await logGame(db, alex, rivalryId, game(), NOW);
    const before = await getBreakdown(db, alex, rivalryId, "8-ball");
    const set = await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 12, rival: 9 });
    if (!set.ok) throw new Error("setup");
    expect(await undoRivalryChange(db, blair, rivalryId, set.eventId)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 12, rival: 9 });
    expect(await undoRivalryChange(db, alex, rivalryId, set.eventId)).toEqual({ ok: true });
    expect(await getBreakdown(db, alex, rivalryId, "8-ball")).toEqual(before);
    expect(await undoRivalryChange(db, alex, rivalryId, set.eventId)).toEqual({ ok: false, problem: "not-found" });
  });

  it("6.y: Undo of a second typed score goes back to the first typed score", async () => {
    const { alex, rivalryId } = await pair("T6");
    await setTypedScore(db, alex, rivalryId, { gameType: "9-ball", you: 5, rival: 5 });
    const second = await setTypedScore(db, alex, rivalryId, { gameType: "9-ball", you: 7, rival: 6 });
    if (!second.ok) throw new Error("setup");
    await undoRivalryChange(db, alex, rivalryId, second.eventId);
    expect(await getScore(db, alex, rivalryId, "9-ball")).toMatchObject({ you: 5, rival: 5 });
  });

  it("works for the starter before the rival has joined", async () => {
    const alex = await addPlayer(db, "Alex T7");
    const { rivalryId } = (await startRivalry(db, alex, "Casey"))!;
    expect((await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 4, rival: 2 })).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 4, rival: 2 });
  });
});

describe("reset (checks 9, 10, 12)", () => {
  it("takes every game and typed score off, keeps players and pubs, and Undo restores it all exactly", async () => {
    const { alex, blair, rivalryId } = await pair("R1");
    const g = await logGame(db, alex, rivalryId, game({ wonBy: "conceded" }), NOW);
    await logGame(db, blair, rivalryId, game({ gameType: "9-ball", wonBy: "sank_nine", venueName: "Kings Cue" }), NOW);
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 12, rival: 9 });
    const before = [await getBreakdown(db, alex, rivalryId, "8-ball"), await getBreakdown(db, alex, rivalryId, "9-ball")];
    const games = await listLatestGames(db, alex, rivalryId, "8-ball", null);

    const reset = await resetRivalry(db, blair, rivalryId, { saveKey: key() });
    if (!reset.ok) throw new Error("reset");
    for (const type of ["8-ball", "9-ball"] as const) {
      expect(await getScore(db, alex, rivalryId, type)).toEqual({ you: 0, rival: 0, games: 0 });
      const b = await getBreakdown(db, alex, rivalryId, type);
      expect([b.overall.games, b.venues.length, b.typedIn]).toEqual([0, 0, { you: 0, rival: 0 }]);
    }
    expect(await listLatestGames(db, alex, rivalryId, "8-ball", null)).toEqual([]);
    expect(await getRivalry(db, alex, rivalryId)).toMatchObject({ rivalJoined: true });
    expect(await getRivalry(db, blair, rivalryId)).not.toBeNull();
    // 12.1: one tap logs a game and shows 1–0, and the pubs are still offered.
    expect((await logGame(db, alex, rivalryId, game(), NOW)).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 1, rival: 0 });
    // A game the reset removed can't be brought back one by one.
    if (!g.ok) throw new Error("setup");
    expect(await undoDeleteGame(db, blair, rivalryId, g.gameId)).toEqual({ ok: false, problem: "not-found" });

    // A game logged after the reset is a later change in the rivalry's data, but not an event: Undo still works and brings everything back.
    expect(await undoRivalryChange(db, alex, rivalryId, reset.eventId)).toEqual({ ok: false, problem: "not-found" });
    expect(await undoRivalryChange(db, blair, rivalryId, reset.eventId)).toEqual({ ok: true });
    const after = [await getBreakdown(db, alex, rivalryId, "8-ball"), await getBreakdown(db, alex, rivalryId, "9-ball")];
    expect(after[1]).toEqual(before[1]);
    expect(after[0].typedIn).toEqual(before[0].typedIn);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", null)).length).toBe(games.length + 1);
  });

  it("Undo straight after a reset restores the breakdowns and typed score exactly", async () => {
    const { alex, blair, rivalryId } = await pair("R2");
    await logGame(db, alex, rivalryId, game(), NOW);
    await setTypedScore(db, alex, rivalryId, { gameType: "9-ball", you: 3, rival: 8 });
    const before = [await getBreakdown(db, alex, rivalryId, "8-ball"), await getBreakdown(db, alex, rivalryId, "9-ball")];
    const reset = await resetRivalry(db, alex, rivalryId);
    if (!reset.ok) throw new Error("reset");
    expect(await undoRivalryChange(db, blair, rivalryId, reset.eventId)).toEqual({ ok: false, problem: "not-found" });
    await undoRivalryChange(db, alex, rivalryId, reset.eventId);
    expect([await getBreakdown(db, alex, rivalryId, "8-ball"), await getBreakdown(db, alex, rivalryId, "9-ball")]).toEqual(before);
  });

  it("leaves a game the player deleted earlier deleted, after reset and Undo", async () => {
    const { alex, rivalryId } = await pair("R3");
    const old = await logGame(db, alex, rivalryId, game(), NOW);
    await logGame(db, alex, rivalryId, game(), NOW);
    if (!old.ok) throw new Error("setup");
    await deleteGame(db, alex, rivalryId, old.gameId);
    const reset = await resetRivalry(db, alex, rivalryId);
    if (!reset.ok) throw new Error("reset");
    await undoRivalryChange(db, alex, rivalryId, reset.eventId);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 1, games: 1 });
  });

  it("Undo is refused once the other player has changed something since (nothing is overwritten)", async () => {
    const { alex, blair, rivalryId } = await pair("R4");
    await logGame(db, alex, rivalryId, game(), NOW);
    const reset = await resetRivalry(db, alex, rivalryId);
    if (!reset.ok) throw new Error("reset");
    await setTypedScore(db, blair, rivalryId, { gameType: "8-ball", you: 2, rival: 2 });
    expect(await undoRivalryChange(db, alex, rivalryId, reset.eventId)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 2, rival: 2 });
  });

  it("works for the starter before the rival has joined, keeping the invite", async () => {
    const alex = await addPlayer(db, "Alex R5");
    const blair = await addPlayer(db, "Blair R5");
    const { rivalryId, token } = (await startRivalry(db, alex, "Casey"))!;
    await logGame(db, alex, rivalryId, game(), NOW);
    expect((await resetRivalry(db, alex, rivalryId)).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 0, rival: 0 });
    expect(await joinByInvite(db, blair, token)).toBe(rivalryId);
  });
});

describe("delete (checks 14, 15, 16, 17)", () => {
  it("is gone for both players and for everyone; an unused invite stops working and adds nobody; Undo restores everything", async () => {
    const alex = await addPlayer(db, "Alex D1");
    const blair = await addPlayer(db, "Blair D1");
    const stranger = await addPlayer(db, "Cass D1");
    const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;
    await logGame(db, alex, rivalryId, game(), NOW);
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 5, rival: 1 });

    const del = await deleteRivalry(db, alex, rivalryId, { saveKey: key() });
    if (!del.ok) throw new Error("delete");
    expect(await getRivalry(db, alex, rivalryId)).toBeNull();
    expect((await listRivalries(db, alex)).some((r) => r.id === rivalryId)).toBe(false);
    expect(await lookupInvite(db, blair, token)).toEqual({ state: "unknown" });
    expect(await joinByInvite(db, blair, token)).toBeNull();
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 0, rival: 0, games: 0 });
    expect(await logGame(db, alex, rivalryId, game(), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 1, rival: 1 })).toEqual({ ok: false, problem: "not-found" });
    expect(await resetRivalry(db, alex, rivalryId)).toEqual({ ok: false, problem: "not-found" });
    expect(await undoRivalryChange(db, stranger, rivalryId, del.eventId)).toEqual({ ok: false, problem: "not-found" });

    expect(await undoRivalryChange(db, alex, rivalryId, del.eventId)).toEqual({ ok: true });
    expect(await getRivalry(db, alex, rivalryId)).not.toBeNull();
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 5, rival: 1, games: 1 });
    expect(await lookupInvite(db, blair, token)).toMatchObject({ state: "open" });
  });

  it("the rival, once joined, sees it gone and cannot log into it; only the one who deleted can Undo", async () => {
    const { alex, blair, rivalryId } = await pair("D2");
    const del = await deleteRivalry(db, blair, rivalryId);
    if (!del.ok) throw new Error("delete");
    expect(await getRivalry(db, alex, rivalryId)).toBeNull();
    expect(await logGame(db, alex, rivalryId, game(), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await undoRivalryChange(db, alex, rivalryId, del.eventId)).toEqual({ ok: false, problem: "not-found" });
    expect(await undoRivalryChange(db, blair, rivalryId, del.eventId)).toEqual({ ok: true });
  });

  it("leaves the player's other rivalries untouched (19)", async () => {
    const { alex, blair, rivalryId } = await pair("D3");
    const other = (await startRivalry(db, alex, "Dana"))!.rivalryId;
    await logGame(db, alex, other, game(), NOW);
    await setTypedScore(db, alex, other, { gameType: "8-ball", you: 6, rival: 6 });
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 1, rival: 1 });
    await resetRivalry(db, alex, rivalryId);
    await deleteRivalry(db, blair, rivalryId);
    expect(await getScore(db, alex, other, "8-ball")).toMatchObject({ you: 6, rival: 6, games: 1 });
    expect(await getRivalry(db, alex, other)).not.toBeNull();
  });
});

describe("who can do it (17, 18)", () => {
  it("a player who isn't in the rivalry, and a made-up id, get not-found and nothing changes", async () => {
    const { alex, rivalryId } = await pair("P1");
    const stranger = await addPlayer(db, "Cass P1");
    await logGame(db, alex, rivalryId, game(), NOW);
    for (const id of [rivalryId, crypto.randomUUID(), "not-a-uuid"]) {
      expect(await setTypedScore(db, stranger, id, { gameType: "8-ball", you: 1, rival: 1 })).toEqual({ ok: false, problem: "not-found" });
      // Even a bad number looks the same to a stranger.
      expect(await setTypedScore(db, stranger, id, { gameType: "8-ball", you: -1, rival: 1 })).toEqual({ ok: false, problem: "not-found" });
      expect(await resetRivalry(db, stranger, id)).toEqual({ ok: false, problem: "not-found" });
      expect(await deleteRivalry(db, stranger, id)).toEqual({ ok: false, problem: "not-found" });
      expect(await getRivalryActivity(db, stranger, id)).toBeNull();
    }
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 1, games: 1 });
    expect(await getRivalry(db, alex, rivalryId)).not.toBeNull();
  });
});

describe("a repeated request is applied once (20)", () => {
  it("a repeated typed score, reset and delete with the same key give the same answer and change nothing more", async () => {
    const { alex, blair, rivalryId } = await pair("K1");
    const k1 = key();
    const first = await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 3, rival: 2, saveKey: k1 });
    await logGame(db, blair, rivalryId, game(), NOW);
    // The repeat (a lost answer, then "Try again") must not overwrite the score nor add a second event.
    expect(await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 3, rival: 2, saveKey: k1 })).toEqual(first);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 3, rival: 3 });

    const k2 = key();
    const reset = await resetRivalry(db, alex, rivalryId, { saveKey: k2 });
    await logGame(db, alex, rivalryId, game(), NOW);
    expect(await resetRivalry(db, alex, rivalryId, { saveKey: k2 })).toEqual(reset);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 1, rival: 0 });

    const k3 = key();
    const del = await deleteRivalry(db, alex, rivalryId, { saveKey: k3 });
    if (!del.ok) throw new Error("delete");
    await undoRivalryChange(db, alex, rivalryId, del.eventId);
    // Even after Undo, the same key does not delete it again.
    expect(await deleteRivalry(db, alex, rivalryId, { saveKey: k3 })).toEqual(del);
    expect(await getRivalry(db, alex, rivalryId)).not.toBeNull();
  });
});

describe("what the rival sees (7, 11, 15)", () => {
  it("records who and when for a typed score, a reset and a delete, from each player's side", async () => {
    const { alex, blair, rivalryId } = await pair("L1");
    expect(await getRivalryActivity(db, blair, rivalryId)).toEqual({ deleted: null, latest: null, changes: { "8-ball": null, "9-ball": null } });

    await setTypedScore(db, alex, rivalryId, { gameType: "9-ball", you: 12, rival: 9 });
    const seenByBlair = await getRivalryActivity(db, blair, rivalryId);
    expect(seenByBlair?.latest).toMatchObject({ kind: "set_score", gameType: "9-ball", you: 9, rival: 12, by: `Alex L1`, byYou: false });
    expect(seenByBlair?.latest?.at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect((await getRivalryActivity(db, alex, rivalryId))?.latest).toMatchObject({ you: 12, rival: 9, by: "you", byYou: true });

    const reset = await resetRivalry(db, alex, rivalryId);
    expect((await getRivalryActivity(db, blair, rivalryId))?.latest).toMatchObject({ kind: "reset", by: "Alex L1" });
    if (!reset.ok) throw new Error("reset");
    await undoRivalryChange(db, alex, rivalryId, reset.eventId);
    expect((await getRivalryActivity(db, blair, rivalryId))?.latest).toMatchObject({ kind: "set_score" });

    const del = await deleteRivalry(db, alex, rivalryId);
    expect((await getRivalryActivity(db, blair, rivalryId))?.deleted).toMatchObject({ by: "Alex L1", byYou: false });
    if (!del.ok) throw new Error("delete");
    // F3: once deleted, neither former player gets the last typed score, only who deleted it and when.
    for (const viewer of [alex, blair]) expect(await getRivalryActivity(db, viewer, rivalryId)).toMatchObject({ latest: null, changes: { "8-ball": null, "9-ball": null } });
    await undoRivalryChange(db, alex, rivalryId, del.eventId);
    expect((await getRivalryActivity(db, blair, rivalryId))?.deleted).toBeNull();
  });
});

describe("the changed line (check 8, 10, 13)", () => {
  it("words a typed score and a reset from the viewer's side, today or on a day", () => {
    const set = { id: "e1", kind: "set_score" as const, you: 30, rival: 24, by: "Sam", byYou: false, at: "2026-12-22T05:11:00Z" };
    expect(changedLine(set, "2026-12-22")).toBe("Score set to 30–24 by Sam today");
    expect(changedLine({ ...set, byYou: true, by: "you" }, "2026-12-23")).toBe("Score set to 30–24 by you on Tue 22 Dec");
    expect(changedLine({ id: "e2", kind: "reset", by: "Sam", byYou: true, at: "2026-12-22T05:11:00Z" }, "2026-12-22")).toBe("Reset to 0–0 by you today");
  });

  it("is kept for each type, covers both types after a reset, and goes when a game of that type is logged after it", async () => {
    const { alex, blair, rivalryId } = await pair("C1");
    await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 5, rival: 3 });
    let seen = await getRivalryActivity(db, blair, rivalryId);
    expect(seen?.changes["8-ball"]).toMatchObject({ kind: "set_score", you: 3, rival: 5, by: "Alex C1" });
    expect(seen?.changes["9-ball"]).toBeNull();

    await logGame(db, blair, rivalryId, game(), new Date());
    seen = await getRivalryActivity(db, blair, rivalryId);
    expect(seen?.changes["8-ball"]).toBeNull();

    await resetRivalry(db, alex, rivalryId);
    seen = await getRivalryActivity(db, blair, rivalryId);
    expect(seen?.changes["8-ball"]).toMatchObject({ kind: "reset" });
    expect(seen?.changes["9-ball"]).toMatchObject({ kind: "reset" });

    await logGame(db, blair, rivalryId, game({ gameType: "9-ball", wonBy: "sank_nine" }), new Date());
    seen = await getRivalryActivity(db, blair, rivalryId);
    expect(seen?.changes["9-ball"]).toBeNull();
    expect(seen?.changes["8-ball"]).toMatchObject({ kind: "reset" });
  });

  it("gives the page a signature that moves with every change, and back with Undo", async () => {
    const { alex, rivalryId } = await pair("C2");
    const before = activitySignature((await getRivalryActivity(db, alex, rivalryId))!);
    const set = await setTypedScore(db, alex, rivalryId, { gameType: "8-ball", you: 1, rival: 2 });
    if (!set.ok) throw new Error("set");
    const after = activitySignature((await getRivalryActivity(db, alex, rivalryId))!);
    expect(after).not.toBe(before);
    await undoRivalryChange(db, alex, rivalryId, set.eventId);
    expect(activitySignature((await getRivalryActivity(db, alex, rivalryId))!)).toBe(before);
  });
});
