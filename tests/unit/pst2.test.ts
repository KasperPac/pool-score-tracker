import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { deleteGame, editGame, listLatestGames, logGame, undoDeleteGame, type NewGame } from "../../lib/games.ts";
import { getHouseRules, saveHouseRules } from "../../lib/house-rules.ts";
import { getRivalry, joinByInvite, startRivalry } from "../../lib/rivalries.ts";
import { deleteRivalry, resetRivalry, setTypedScore, undoRivalryChange } from "../../lib/rivalry-changes.ts";
import { getBreakdown } from "../../lib/scores.ts";
import { getStandings, PUB_NOT_RECORDED, type Night, type Standings } from "../../lib/standings.ts";
import { migrate, migrationsDir } from "../../scripts/migrate.ts";
import { addPlayer } from "../helpers/pglite.ts";

// PST-2 part 1 (KAS-1904): the server side. Test names start with the step number of docs/test-scripts/PST-2.md.
// R8 to R13 are the script's own tables. The days are D0 = 21 Dec 2026 (the run day) and the days before it.

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

const NOW = new Date("2026-12-21T10:00:00Z");
const D0 = "2026-12-21";
const D1 = "2026-12-20";
const D2 = "2026-12-19";
const D3 = "2026-12-18";

interface Pair {
  a: string;
  b: string;
  id: string;
}

async function pair(label: string): Promise<Pair> {
  const a = await addPlayer(db, `Alex ${label}`);
  const b = await addPlayer(db, `Blair ${label}`);
  const { rivalryId, token } = (await startRivalry(db, a, "Blair"))!;
  await joinByInvite(db, b, token);
  return { a, b, id: rivalryId };
}

type Who = "a" | "b";

/** One tap by `by`; `winner` is A or B. The pub is a name typed (new or existing), or none. */
async function log(p: Pair, by: Who, winner: Who, date: string, pub: string | null, type: "8-ball" | "9-ball" = "8-ball", extra: Partial<NewGame> = {}): Promise<{ id: string; badges: string[] }> {
  const viewer = by === "a" ? p.a : p.b;
  const result = await logGame(db, viewer, p.id, { winner: winner === by ? "me" : "rival", gameType: type, playedOn: date, venueName: pub ?? undefined, ...extra }, NOW);
  if (!result.ok) throw new Error(`log failed: ${result.problem}`);
  return { id: result.gameId, badges: result.badges.map((badge) => badge.key) };
}

const standings = async (p: Pair, viewer: Who = "a"): Promise<Standings> => (await getStandings(db, viewer === "a" ? p.a : p.b, p.id))!;
const line = (night: Night) => `${night.playedOn} ${night.title}, ${night.result === "draw" ? "drawn" : night.result} ${night.you}-${night.rival}`;
const tally = (s: Standings, type: "8-ball" | "9-ball" = "8-ball") => [s[type].nightsTally.you, s[type].nightsTally.rival, s[type].nightsTally.drawn];

/** R8: the script's nights table, V1 to V13, in the order logged. */
async function r8(label: string) {
  const p = await pair(label);
  const v: string[] = [];
  const add = async (by: Who, winner: Who, date: string, pub: string | null, type: "8-ball" | "9-ball" = "8-ball") => v.push((await log(p, by, winner, date, pub, type)).id);
  await add("a", "a", D3, "The Royal");
  await add("b", "b", D3, "The Royal");
  await add("a", "a", D3, "The Royal");
  await add("b", "b", D3, "The Fox");
  await add("b", "b", D3, "The Fox");
  await add("a", "a", D2, "The Royal");
  await add("b", "b", D2, "The Royal");
  await add("a", "a", D2, "The Royal");
  await add("b", "b", D2, "The Royal");
  await add("a", "a", D1, "Kings Cue");
  await add("b", "b", D1, "Kings Cue", "9-ball");
  await add("a", "a", D0, null);
  await add("b", "b", D0, null);
  return { p, v };
}

/** An edit that changes only what is given, from the viewer's side (the edit sheet sends every field). */
async function edit(p: Pair, by: Who, gameId: string, over: Partial<NewGame>) {
  const current = (await listLatestGames(db, by === "a" ? p.a : p.b, p.id, over.gameType === "9-ball" ? "9-ball" : "8-ball", null)).find((game) => game.id === gameId);
  if (!current) throw new Error("no such game");
  const result = await editGame(db, by === "a" ? p.a : p.b, p.id, gameId, { winner: current.viewerWon ? "me" : "rival", gameType: current.gameType, playedOn: current.playedOn, venueId: current.venueId ?? undefined, wonBy: current.wonBy ?? undefined, ...over }, NOW);
  return result;
}

describe("22.1 22.2 22.3 22.4 22.5 nights", () => {
  it("22.1 nights › one date at two pubs is two nights, newest first", async () => {
    const { p } = await r8("N1");
    const a = await standings(p, "a");
    expect(a["8-ball"].nights.map(line)).toEqual([
      `${D0} ${PUB_NOT_RECORDED}, drawn 1-1`,
      `${D1} Kings Cue, you 1-0`,
      `${D2} The Royal, drawn 2-2`,
      `${D3} The Royal, you 2-1`,
      `${D3} The Fox, rival 0-2`,
    ]);
    // From Blair's side the same nights read the other way round.
    const b = await standings(p, "b");
    expect(b["8-ball"].nights.map(line)).toEqual([
      `${D0} ${PUB_NOT_RECORDED}, drawn 1-1`,
      `${D1} Kings Cue, rival 0-1`,
      `${D2} The Royal, drawn 2-2`,
      `${D3} The Royal, rival 1-2`,
      `${D3} The Fox, you 2-0`,
    ]);
    expect(a["8-ball"].nights[3].gameIds).toHaveLength(3);
    expect(a["8-ball"].nights[4].gameIds).toHaveLength(2);
  });

  it("22.2 nights › equal games is a drawn night; tally counts won, lost and drawn", async () => {
    const { p } = await r8("N2");
    expect(tally(await standings(p, "a"))).toEqual([2, 1, 2]);
    expect((await standings(p, "a"))["8-ball"].nightsTally.nights).toBe(5);
    expect(tally(await standings(p, "b"))).toEqual([1, 2, 2]);
    // 9-ball: Kings Cue on D−1, Blair won it.
    expect(tally(await standings(p, "a"), "9-ball")).toEqual([0, 1, 0]);
  });

  it("22.3 nights › adding a pub moves the game into that pub's night", async () => {
    const { p, v } = await r8("N3");
    expect((await edit(p, "b", v[11], { venueName: "The Royal" })).ok).toBe(true);
    const a = await standings(p, "a");
    expect(a["8-ball"].nights.slice(0, 2).map(line)).toEqual([`${D0} The Royal, you 1-0`, `${D0} ${PUB_NOT_RECORDED}, rival 0-1`]);
    expect(tally(a)).toEqual([3, 2, 1]);
    expect(a["8-ball"].nightsTally.nights).toBe(6);
    // The by-pub score moves the game from "Not recorded" to The Royal.
    const breakdown = await getBreakdown(db, p.a, p.id, "8-ball");
    expect(breakdown.venueNone).toEqual({ you: 0, rival: 1 });
    expect(breakdown.venues.find((venue) => venue.name === "The Royal")).toMatchObject({ you: 5, rival: 3 });
  });

  it("22.4 nights › date, winner and delete move games between nights; Undo restores", async () => {
    const { p, v } = await r8("N4");
    await edit(p, "b", v[11], { venueName: "The Royal" }); // R8-1
    // (a) V3's date to D−2.
    expect((await edit(p, "a", v[2], { playedOn: D2 })).ok).toBe(true);
    let s = await standings(p);
    expect(s["8-ball"].nights.map(line)).toEqual([
      `${D0} The Royal, you 1-0`,
      `${D0} ${PUB_NOT_RECORDED}, rival 0-1`,
      `${D1} Kings Cue, you 1-0`,
      `${D2} The Royal, you 3-2`,
      `${D3} The Royal, drawn 1-1`,
      `${D3} The Fox, rival 0-2`,
    ]);
    expect(tally(s)).toEqual([3, 2, 1]);
    await edit(p, "a", v[2], { playedOn: D3 });
    expect(tally(await standings(p))).toEqual([3, 2, 1]);
    // (b) V4's winner to A.
    await edit(p, "b", v[3], { winner: "rival" });
    s = await standings(p);
    expect(s["8-ball"].nights.find((night) => night.title === "The Fox")).toMatchObject({ result: "draw", you: 1, rival: 1 });
    expect(tally(s)).toEqual([3, 1, 2]);
    await edit(p, "b", v[3], { winner: "me" });
    expect(tally(await standings(p))).toEqual([3, 2, 1]);
    // (c) V10 is the only 8-ball game of D−1: the night goes; the 9-ball night stays; Undo brings it back.
    expect((await deleteGame(db, p.a, p.id, v[9])).ok).toBe(true);
    s = await standings(p);
    expect(s["8-ball"].nights.some((night) => night.playedOn === D1)).toBe(false);
    expect(tally(s)).toEqual([2, 2, 1]);
    expect(s["9-ball"].nights.map(line)).toEqual([`${D1} Kings Cue, rival 0-1`]);
    expect((await undoDeleteGame(db, p.a, p.id, v[9])).ok).toBe(true);
    s = await standings(p);
    expect(s["8-ball"].nights.find((night) => night.playedOn === D1)).toMatchObject({ title: "Kings Cue", result: "you", you: 1, rival: 0 });
    expect(tally(s)).toEqual([3, 2, 1]);
  });

  it("22.5 nights › a night shows only its own game type", async () => {
    const { p } = await r8("N5");
    const s = await standings(p);
    expect(s["8-ball"].nights.filter((night) => night.playedOn === D1).map(line)).toEqual([`${D1} Kings Cue, you 1-0`]);
    expect(s["9-ball"].nights.map(line)).toEqual([`${D1} Kings Cue, rival 0-1`]);
    expect(s["8-ball"].nights.find((night) => night.playedOn === D1)?.gameIds).toHaveLength(1);
    expect(s["9-ball"].nightsTally.nights).toBe(1);
  });
});

describe("22.6 22.7 22.8 streaks and last 10", () => {
  /** R9: X1 to X7 on D0 at The Royal. */
  async function r9(label: string, upTo = 7) {
    const p = await pair(label);
    const plan: [Who, Who][] = [["a", "a"], ["a", "a"], ["b", "b"], ["a", "a"], ["a", "a"], ["b", "a"], ["a", "b"]];
    const ids: string[] = [];
    const seen: string[] = [];
    for (const [by, winner] of plan.slice(0, upTo)) {
      ids.push((await log(p, by, winner, D0, "The Royal")).id);
      const s = await standings(p);
      const current = s["8-ball"].streaks.current;
      seen.push(`${current?.side}:${current?.length} ${s["8-ball"].streaks.longest.you}/${s["8-ball"].streaks.longest.rival}`);
    }
    return { p, ids, seen };
  }

  it("22.6 streaks › current and longest from the order of games", async () => {
    const { p, seen } = await r9("S1");
    expect(seen).toEqual(["you:1 1/0", "you:2 2/0", "rival:1 2/1", "you:1 2/1", "you:2 2/1", "you:3 3/1", "rival:1 3/1"]);
    // From Blair's side the sides swap.
    const b = await standings(p, "b");
    expect(b["8-ball"].streaks.current).toEqual({ side: "you", length: 1 });
    expect(b["8-ball"].streaks.longest).toEqual({ you: 1, rival: 3 });
  });

  it("22.7 streaks › a date change re-orders and re-counts", async () => {
    const { p, ids } = await r9("S2");
    // (a) X3 to D−1: order X3, X1, X2, X4, X5, X6, X7.
    await edit(p, "a", ids[2], { playedOn: D1 });
    let s = await standings(p);
    expect(s["8-ball"].streaks.current).toEqual({ side: "rival", length: 1 });
    expect(s["8-ball"].streaks.longest).toEqual({ you: 5, rival: 1 });
    expect(s["8-ball"].badges.map((badge) => badge.key)).toContain("8-ball:streak:5:you");
    expect(s["8-ball"].badges.find((badge) => badge.key === "8-ball:streak:5:you")?.earnedOn).toBe(D0);
    // (b) X7 to D−1 too: order X3, X7, X1, X2, X4, X5, X6.
    await edit(p, "b", ids[6], { playedOn: D1 });
    s = await standings(p);
    expect(s["8-ball"].streaks.current).toEqual({ side: "you", length: 5 });
    expect(s["8-ball"].streaks.longest).toEqual({ you: 5, rival: 2 });
    // (c) both back to D0.
    await edit(p, "a", ids[2], { playedOn: D0 });
    await edit(p, "b", ids[6], { playedOn: D0 });
    s = await standings(p);
    expect(s["8-ball"].streaks.current).toEqual({ side: "rival", length: 1 });
    expect(s["8-ball"].streaks.longest).toEqual({ you: 3, rival: 1 });
    const keys = s["8-ball"].badges.map((badge) => badge.key);
    expect(keys).toContain("8-ball:streak:3:you");
    expect(keys).not.toContain("8-ball:streak:5:you");
  });

  it("22.8 last 10 › ten most recent, newest first, from each player's side", async () => {
    const { p, v } = await r8("L1");
    await edit(p, "b", v[11], { venueName: "The Royal" });
    const a = await standings(p, "a");
    const rows = a["8-ball"].last10;
    expect(rows).toHaveLength(10);
    expect(rows.map((row) => [row.id, row.viewerWon])).toEqual([
      [v[12], false], [v[11], true], [v[9], true], [v[8], false], [v[7], true], [v[6], false], [v[5], true], [v[4], false], [v[3], false], [v[2], true],
    ]);
    expect(rows[0]).toMatchObject({ playedOn: D0, venueName: null });
    expect(rows[1]).toMatchObject({ playedOn: D0, venueName: "The Royal" });
    expect(rows.some((row) => row.id === v[1] || row.id === v[0])).toBe(false);
    const b = await standings(p, "b");
    expect(b["8-ball"].last10.map((row) => row.viewerWon)).toEqual([true, false, false, true, false, true, false, true, true, false]);
    expect(a["9-ball"].last10.map((row) => row.id)).toEqual([v[10]]);
    // Four games show four.
    const q = await pair("L2");
    for (const [by, winner] of [["a", "a"], ["a", "a"], ["b", "b"], ["a", "a"]] as [Who, Who][]) await log(q, by, winner, D0, "The Royal");
    expect((await standings(q))["8-ball"].last10).toHaveLength(4);
  });
});

describe("22.9 22.10 typed-in points and reset", () => {
  /** R11: M1 to M4. */
  async function r11(label: string) {
    const p = await pair(label);
    await log(p, "a", "a", D1, "The Royal");
    await log(p, "a", "a", D1, "The Royal");
    await log(p, "a", "a", D0, "The Fox");
    await log(p, "b", "b", D0, "The Fox");
    return p;
  }
  const sections = (s: Standings) => JSON.stringify({ n: s["8-ball"].nights, t: s["8-ball"].nightsTally, st: s["8-ball"].streaks, l: s["8-ball"].last10, b: s["8-ball"].badges, r: s.rounds });

  it("22.9 typed score › nights, streaks, last 10, badges and rounds count logged games only", async () => {
    const p = await r11("T1");
    const before = await standings(p);
    expect(before["8-ball"].countedFromLoggedGames).toBe(false);
    expect(before["8-ball"].nights.map(line)).toEqual([`${D0} The Fox, drawn 1-1`, `${D1} The Royal, you 2-0`]);
    expect(before["8-ball"].streaks.current).toEqual({ side: "rival", length: 1 });
    expect(before.rounds).toMatchObject({ you: 1, rival: 3 });
    expect((await setTypedScore(db, p.a, p.id, { gameType: "8-ball", you: 12, rival: 9 })).ok).toBe(true);
    const breakdown = await getBreakdown(db, p.a, p.id, "8-ball");
    expect(breakdown.overall).toMatchObject({ you: 12, rival: 9 });
    expect(breakdown.typedIn).toEqual({ you: 9, rival: 8 });
    const after = await standings(p);
    expect(sections(after)).toBe(sections(before));
    expect(after["8-ball"].countedFromLoggedGames).toBe(true);
    expect(after.roundsCountedFromLoggedGames).toBe(true);
    // The other type has no typed-in amount.
    expect(after["9-ball"].countedFromLoggedGames).toBe(false);
  });

  it("22.10 reset › new sections empty, house rules kept; Undo brings all back", async () => {
    const p = await r11("T2");
    await saveHouseRules(db, p.a, p.id, { foul: "ball_in_hand", blackOnBreak: "wins", ownRules: "QA R11 rules" });
    await setTypedScore(db, p.a, p.id, { gameType: "8-ball", you: 12, rival: 9 });
    const before = await standings(p);
    const beforeB = await standings(p, "b");
    expect(before["8-ball"].badges.map((badge) => [badge.key, badge.earnedOn])).toEqual([["8-ball:streak:3:you", D0]]); // earned by M3
    const reset = await resetRivalry(db, p.b, p.id);
    expect(reset.ok).toBe(true);
    for (const viewer of ["a", "b"] as Who[]) {
      const s = await standings(p, viewer);
      expect(s["8-ball"].nights).toEqual([]);
      expect(s["8-ball"].nightsTally).toEqual({ you: 0, rival: 0, drawn: 0, nights: 0 });
      expect(s["8-ball"].streaks).toEqual({ current: null, longest: { you: 0, rival: 0 } });
      expect(s["8-ball"].last10).toEqual([]);
      expect(s["8-ball"].badges).toEqual([]);
      expect(s.rounds).toMatchObject({ you: 0, rival: 0 });
      expect(s.houseRules).toMatchObject({ set: true, foul: "ball_in_hand", blackOnBreak: "wins", ownRules: "QA R11 rules" });
      expect(s.houseRules.changedBy).toEqual({ you: viewer === "a", name: `Alex T2` });
    }
    expect((await undoRivalryChange(db, p.b, p.id, (reset as { eventId: string }).eventId)).ok).toBe(true);
    expect(JSON.stringify(await standings(p))).toBe(JSON.stringify(before));
    expect(JSON.stringify(await standings(p, "b"))).toBe(JSON.stringify(beforeB));
    expect((await getBreakdown(db, p.a, p.id, "8-ball")).overall).toMatchObject({ you: 12, rival: 9 });
  });

  it("22.10 reset › notes and who broke come back with Undo, exactly", async () => {
    const p = await pair("T3");
    const g = await log(p, "a", "a", D0, "The Royal", "8-ball", { brokeBy: "me", breakAndDish: true, note: "Blair’s rack 🎱" });
    const before = await listLatestGames(db, p.b, p.id, "8-ball", null);
    const reset = await resetRivalry(db, p.a, p.id);
    expect((await standings(p, "b"))["8-ball"].last10).toEqual([]);
    expect(await listLatestGames(db, p.b, p.id, "8-ball", null)).toEqual([]);
    expect((await undoRivalryChange(db, p.a, p.id, (reset as { eventId: string }).eventId)).ok).toBe(true);
    expect(await listLatestGames(db, p.b, p.id, "8-ball", null)).toEqual(before);
    expect(before[0]).toMatchObject({ id: g.id, brokeBy: "rival", breakAndDish: true, note: { text: "Blair’s rack 🎱", editedBy: null } });
  });
});

describe("22.11 22.12 rounds bought", () => {
  /** R10: Q1 to Q5. */
  async function r10(label: string) {
    const p = await pair(label);
    await log(p, "a", "a", D0, "The Royal");
    await log(p, "b", "b", D0, "The Royal");
    await log(p, "a", "a", D0, "The Royal");
    await log(p, "a", "a", D1, "The Royal", "9-ball");
    await log(p, "b", "b", D0, "The Royal");
    return p;
  }
  const rounds = (s: Standings) => (s.rounds ? [s.rounds.you, s.rounds.rival] : null);

  it("22.11 rounds › one per game lost, across both types", async () => {
    const p = await pair("R0");
    // A new rivalry: "No house rules yet", and the default rounds rule, together.
    const fresh = await standings(p);
    expect(fresh.houseRules).toMatchObject({ set: false, roundsRule: "per_game", roundsOn: true, changedBy: null, foul: null, blackOnBreak: null, ownRules: null });
    expect(fresh.rounds).toEqual({ rule: "per_game", you: 0, rival: 0 });
    const q = await r10("R1");
    expect(rounds(await standings(q, "a"))).toEqual([2, 3]);
    expect(rounds(await standings(q, "b"))).toEqual([3, 2]);
    // One tally for the rivalry: it doesn't depend on which game type's view is open.
    expect((await standings(q)).rounds).toMatchObject({ rule: "per_game", you: 2, rival: 3 });
  });

  it("22.12 rounds › per night counts nights lost, not draws; off hides it; on again loses nothing", async () => {
    const p = await r10("R2");
    // (a) after each night: D0 drawn 2–2 gives none; D−1 9-ball A won, so B buys one.
    await saveHouseRules(db, p.a, p.id, { roundsRule: "per_night" });
    expect(rounds(await standings(p))).toEqual([0, 1]);
    // (b) Q6: B won at The Fox on D−2.
    await log(p, "b", "b", D2, "The Fox");
    expect(rounds(await standings(p))).toEqual([1, 1]);
    // (c) off: hidden for both; Q7 is logged meanwhile.
    await saveHouseRules(db, p.b, p.id, { roundsRule: "off" });
    expect((await standings(p, "a")).rounds).toBeNull();
    expect((await standings(p, "b")).rounds).toBeNull();
    expect((await standings(p)).houseRules).toMatchObject({ roundsRule: "off", roundsOn: false, roundsPer: "night" });
    await log(p, "a", "a", D0, "The Royal");
    // (d) back on: with the rule set before it was turned off, nothing lost.
    await saveHouseRules(db, p.a, p.id, { roundsRule: "on" });
    expect((await standings(p)).houseRules).toMatchObject({ roundsRule: "per_night", roundsOn: true });
    expect(rounds(await standings(p))).toEqual([1, 2]);
    await saveHouseRules(db, p.a, p.id, { roundsRule: "per_game" });
    expect(rounds(await standings(p))).toEqual([3, 4]);
    expect(rounds(await standings(p, "b"))).toEqual([4, 3]);
  });

  it("22.12 rounds › a rivalry never changed turns back on to after each game", async () => {
    const p = await r10("R3");
    await saveHouseRules(db, p.a, p.id, { roundsRule: "off" });
    expect((await standings(p)).rounds).toBeNull();
    await saveHouseRules(db, p.b, p.id, { roundsRule: "on" });
    expect(rounds(await standings(p))).toEqual([2, 3]);
    expect((await standings(p)).houseRules.roundsRule).toBe("per_game");
  });

  it("22.12 rounds › a night is one night across both types, and a drawn night gives no round", async () => {
    const { p, v } = await r8("R4");
    await edit(p, "b", v[11], { venueName: "The Royal" });
    expect(rounds(await standings(p))).toEqual([7, 6]);
    await saveHouseRules(db, p.a, p.id, { roundsRule: "per_night" });
    // D−1 Kings Cue: V10 8-ball A, V11 9-ball B is one drawn night. Counting two nights would give 3 / 3.
    expect(rounds(await standings(p))).toEqual([2, 2]);
    expect((await standings(p))["8-ball"].nights.find((night) => night.playedOn === D1)).toMatchObject({ result: "you" });
    expect((await standings(p))["9-ball"].nights.find((night) => night.playedOn === D1)).toMatchObject({ result: "rival" });
    await saveHouseRules(db, p.a, p.id, { roundsRule: "per_game" });
    expect(rounds(await standings(p))).toEqual([7, 6]);
  });
});

describe("22.13 22.14 22.15 badges", () => {
  it("22.13 badges › 3 in a row is shown with its date to both, with a line for the logger", async () => {
    const p = await pair("B1");
    for (const [by, winner] of [["a", "a"], ["a", "a"], ["b", "b"], ["a", "a"], ["a", "a"]] as [Who, Who][]) expect((await log(p, by, winner, D0, "The Royal")).badges).toEqual([]);
    // B logs the game that gives A a third in a row: the answer to B names A's badge.
    const x6 = await log(p, "b", "a", D0, "The Royal");
    expect(x6.badges).toEqual(["8-ball:streak:3:rival"]); // from the logger's (B's) side the badge is the rival's
    for (const viewer of ["a", "b"] as Who[]) {
      const badges = (await standings(p, viewer))["8-ball"].badges;
      expect(badges).toHaveLength(1);
      expect(badges[0]).toMatchObject({ label: "3 in a row", side: viewer === "a" ? "you" : "rival", earnedOn: D0, gameId: x6.id });
    }
    // The next game doesn't take it away and earns nothing new.
    expect((await log(p, "a", "b", D0, "The Royal")).badges).toEqual([]);
    expect((await standings(p))["8-ball"].badges).toHaveLength(1);
  });

  it("22.14 badges › 3, 5, 10 in a row and 10, 25, 50, 100 wins, each type on its own", async () => {
    const p = await pair("B2");
    const earned: Record<number, string[]> = {};
    for (let tap = 1; tap <= 100; tap++) {
      const result = await log(p, "a", "a", D0, null);
      if (result.badges.length) earned[tap] = result.badges;
    }
    expect(earned).toEqual({
      3: ["8-ball:streak:3:you"],
      5: ["8-ball:streak:5:you"],
      10: ["8-ball:streak:10:you", "8-ball:wins:10:you"],
      25: ["8-ball:wins:25:you"],
      50: ["8-ball:wins:50:you"],
      100: ["8-ball:wins:100:you"],
    });
    for (const viewer of ["a", "b"] as Who[]) expect((await standings(p, viewer))["8-ball"].badges.map((badge) => badge.label)).toEqual(["3 in a row", "5 in a row", "10 in a row", "10 wins", "25 wins", "50 wins", "100 wins"]);
    // B wins one: nothing new, nothing lost. Two 9-ball wins earn nothing; a third earns the 9-ball "3 in a row" only.
    expect((await log(p, "b", "b", D0, null)).badges).toEqual([]);
    expect((await standings(p))["8-ball"].badges).toHaveLength(7);
    expect((await log(p, "a", "a", D0, null, "9-ball")).badges).toEqual([]);
    expect((await log(p, "a", "a", D0, null, "9-ball")).badges).toEqual([]);
    expect((await log(p, "a", "a", D0, null, "9-ball")).badges).toEqual(["9-ball:streak:3:you"]);
    const s = await standings(p);
    expect(s["9-ball"].badges.map((badge) => badge.label)).toEqual(["3 in a row"]);
    expect(s["8-ball"].badges).toHaveLength(7);
  }, 120_000);

  it("22.15 badges › worked out from games: edits, deletes and Undo; typed points earn none", async () => {
    const p = await pair("B3");
    const ids: string[] = [];
    for (const [by, winner] of [["a", "a"], ["a", "a"], ["b", "b"], ["a", "a"], ["a", "a"], ["b", "a"]] as [Who, Who][]) ids.push((await log(p, by, winner, D0, "The Royal")).id);
    const has = async (viewer: Who = "a") => (await standings(p, viewer))["8-ball"].badges.map((badge) => badge.key).includes("8-ball:streak:3:you");
    expect(await has()).toBe(true);
    const date = (await standings(p))["8-ball"].badges[0].earnedOn;
    // (a) X5's winner to B: the badge is gone for both, A's longest is 2; the reverse edit brings it back with the same date.
    await edit(p, "b", ids[4], { winner: "me" });
    expect(await has("a")).toBe(false);
    expect(await has("b")).toBe(false);
    expect((await standings(p))["8-ball"].streaks.longest.you).toBe(2);
    await edit(p, "b", ids[4], { winner: "rival" });
    expect(await has()).toBe(true);
    expect((await standings(p))["8-ball"].badges[0].earnedOn).toBe(date);
    expect((await standings(p))["8-ball"].streaks.longest.you).toBe(3);
    // (b) X4 deleted: gone; Undo: back.
    await deleteGame(db, p.a, p.id, ids[3]);
    expect(await has()).toBe(false);
    await undoDeleteGame(db, p.a, p.id, ids[3]);
    expect(await has()).toBe(true);
    // (c) typing 100–0 earns no badge, and leaves the one badge as it was.
    const before = (await standings(p))["8-ball"].badges;
    await setTypedScore(db, p.a, p.id, { gameType: "8-ball", you: 100, rival: 0 });
    expect((await standings(p))["8-ball"].badges).toEqual(before);
    expect((await getBreakdown(db, p.a, p.id, "8-ball")).overall).toMatchObject({ you: 100, rival: 0 });
  });

  it("22.15 badges › a repeated tap with the same save key answers with the same badge line and logs once", async () => {
    const p = await pair("B4");
    await log(p, "a", "a", D0, null);
    await log(p, "a", "a", D0, null);
    const key = crypto.randomUUID();
    const first = await logGame(db, p.a, p.id, { winner: "me", gameType: "8-ball", playedOn: D0, saveKey: key }, NOW);
    const again = await logGame(db, p.a, p.id, { winner: "me", gameType: "8-ball", playedOn: D0, saveKey: key }, NOW);
    expect(first.ok && again.ok && first.gameId === again.gameId).toBe(true);
    expect(first.ok && first.badges.map((badge) => badge.key)).toEqual(["8-ball:streak:3:you"]);
    expect(again.ok && again.badges.map((badge) => badge.key)).toEqual(["8-ball:streak:3:you"]);
    expect((await standings(p))["8-ball"].last10).toHaveLength(3);
  });
});

describe("22.16 22.17 house rules", () => {
  it("22.16 house rules › saved on the rivalry, seen by both, with who changed them", async () => {
    const p = await pair("H1");
    expect((await getHouseRules(db, p.b, p.id))?.set).toBe(false);
    const rules = "R".repeat(300);
    const saved = await saveHouseRules(db, p.a, p.id, { foul: "ball_in_hand", blackOnBreak: "rerack", ownRules: rules });
    expect(saved.ok).toBe(true);
    const seenByB = (await getHouseRules(db, p.b, p.id))!;
    expect(seenByB).toMatchObject({ set: true, foul: "ball_in_hand", blackOnBreak: "rerack", ownRules: rules, changedBy: { you: false, name: "Alex H1" } });
    expect(seenByB.changedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await saveHouseRules(db, p.b, p.id, { foul: "two_shots" });
    const seenByA = (await getHouseRules(db, p.a, p.id))!;
    expect(seenByA).toMatchObject({ foul: "two_shots", blackOnBreak: "rerack", ownRules: rules, changedBy: { you: false, name: "Blair H1" } });
    expect((await getHouseRules(db, p.b, p.id))?.changedBy).toEqual({ you: true, name: "Blair H1" });
  });

  it("22.16 house rules › a repeated save changes nothing, and a choice that isn't one is refused with no change", async () => {
    const p = await pair("H2");
    await saveHouseRules(db, p.a, p.id, { foul: "ball_in_hand" });
    const first = await getHouseRules(db, p.a, p.id);
    await saveHouseRules(db, p.b, p.id, { foul: "ball_in_hand" });
    expect(await getHouseRules(db, p.a, p.id)).toEqual(first);
    for (const bad of [{ foul: "three shots" }, { foul: 3 }, { blackOnBreak: "loses" }, { roundsRule: "weekly" }, { ownRules: 5 }, { ownRules: "x".repeat(501) }]) {
      expect(await saveHouseRules(db, p.b, p.id, { foul: "two_shots", ...bad }), JSON.stringify(bad)).toEqual({ ok: false, problem: "invalid" });
    }
    expect(await getHouseRules(db, p.a, p.id)).toEqual(first);
    // Saving the defaults on a rivalry with none leaves "No house rules yet".
    const q = await pair("H3");
    expect((await saveHouseRules(db, q.a, q.id, { foul: null, roundsRule: "per_game" })).ok).toBe(true);
    expect((await getHouseRules(db, q.a, q.id))?.set).toBe(false);
  });

  it("22.17 house rules › 500-character limit; line breaks, apostrophes and emoji kept", async () => {
    const p = await pair("H4");
    expect((await saveHouseRules(db, p.a, p.id, { ownRules: "x".repeat(500) })).ok).toBe(true);
    expect((await getHouseRules(db, p.b, p.id))?.ownRules).toHaveLength(500);
    expect(await saveHouseRules(db, p.a, p.id, { ownRules: "x".repeat(501) })).toEqual({ ok: false, problem: "invalid" });
    expect((await getHouseRules(db, p.b, p.id))?.ownRules).toHaveLength(500);
    // An emoji is one character: 499 letters and one emoji is 500, though the emoji is two UTF-16 units.
    expect((await saveHouseRules(db, p.a, p.id, { ownRules: `${"y".repeat(499)}🎱` })).ok).toBe(true);
    expect(await saveHouseRules(db, p.a, p.id, { ownRules: `${"y".repeat(500)}🎱` })).toEqual({ ok: false, problem: "invalid" });
    const typed = "Black on the break wins.\n\nBlair's break first 🎱\r\nNo jump shots";
    expect((await saveHouseRules(db, p.a, p.id, { ownRules: typed })).ok).toBe(true);
    expect((await getHouseRules(db, p.b, p.id))?.ownRules).toBe("Black on the break wins.\n\nBlair's break first 🎱\nNo jump shots");
    // Rules of only spaces clear the box; a half of an emoji can't be stored.
    expect(await saveHouseRules(db, p.a, p.id, { ownRules: "\ud83c" })).toEqual({ ok: false, problem: "invalid" });
    await saveHouseRules(db, p.a, p.id, { ownRules: "   " });
    expect((await getHouseRules(db, p.b, p.id))?.ownRules).toBeNull();
  });
});

describe("22.18 22.19 22.20 who broke, break figures and notes", () => {
  /** R13: Y1 to Y6, the details filled in after the tap. */
  async function r13(label: string) {
    const p = await pair(label);
    const y: string[] = [];
    for (const [winner, by] of [["a", "a"], ["a", "a"], ["b", "a"], ["b", "b"], ["a", "b"], ["b", null]] as [Who, Who | null][]) {
      y.push((await log(p, "a", winner, D0, "The Royal")).id);
      if (by) expect((await edit(p, "a", y.at(-1)!, { brokeBy: by === "a" ? "me" : "rival" })).ok).toBe(true);
    }
    expect((await edit(p, "a", y[0], { breakAndDish: true })).ok).toBe(true);
    return { p, y };
  }

  it("22.18 who broke › optional; break and dish only when the breaker won", async () => {
    const { p, y } = await r13("W1");
    // Every game starts as "Not recorded" and logging by one tap needs nothing more.
    const fresh = await pair("W0");
    const g = await log(fresh, "a", "a", D0, null);
    expect((await listLatestGames(db, fresh.a, fresh.id, "8-ball", null)).find((game) => game.id === g.id)).toMatchObject({ brokeBy: null, breakAndDish: false, note: null });
    // Break and dish needs a breaker who won: nobody chosen, or a breaker who lost, is refused and nothing is saved.
    const refused = [
      await edit(p, "a", y[5], { breakAndDish: true }), // Y6: nobody chose
      await edit(p, "a", y[2], { breakAndDish: true }), // Y3: A broke, B won
      await edit(p, "a", y[4], { breakAndDish: true }), // Y5: B broke, A won
    ];
    for (const result of refused) expect(result).toEqual({ ok: false, problem: "invalid" });
    const logged = await logGame(db, p.a, p.id, { winner: "rival", gameType: "8-ball", playedOn: D0, brokeBy: "me", breakAndDish: true }, NOW);
    expect(logged).toEqual({ ok: false, problem: "invalid" });
    const rows = await listLatestGames(db, p.a, p.id, "8-ball", null);
    expect(rows.filter((row) => row.breakAndDish).map((row) => row.id)).toEqual([y[0]]);
    expect(rows).toHaveLength(6);
    // Changing Y1's winner to B with the tick left as it was clears the tick; it is never kept on a breaker who lost.
    expect((await edit(p, "a", y[0], { winner: "rival" })).ok).toBe(true);
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((row) => row.id === y[0])).toMatchObject({ brokeBy: "you", breakAndDish: false });
    expect(await edit(p, "a", y[0], { winner: "rival", breakAndDish: true })).toEqual({ ok: false, problem: "invalid" });
    await edit(p, "a", y[0], { winner: "me", breakAndDish: true });
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((row) => row.id === y[0])).toMatchObject({ brokeBy: "you", breakAndDish: true });
    // Not a choice: refused. Clearing the breaker clears the tick.
    expect(await edit(p, "a", y[1], { brokeBy: "somebody" })).toEqual({ ok: false, problem: "invalid" });
    expect((await edit(p, "a", y[0], { brokeBy: null })).ok).toBe(true);
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((row) => row.id === y[0])).toMatchObject({ brokeBy: null, breakAndDish: false });
  });

  it("22.19 who broke › won-when-breaking and break-and-dish per player, per type", async () => {
    const { p, y } = await r13("W2");
    const a = (await standings(p, "a"))["8-ball"].breaks;
    expect(a).toEqual({ you: { broke: 3, won: 2, breakAndDish: 1 }, rival: { broke: 2, won: 1, breakAndDish: 0 }, notRecorded: 1 });
    const b = (await standings(p, "b"))["8-ball"].breaks;
    expect(b).toEqual({ you: { broke: 2, won: 1, breakAndDish: 0 }, rival: { broke: 3, won: 2, breakAndDish: 1 }, notRecorded: 1 });
    // Y7: a 9-ball win, A broke. The 9-ball view shows A 1 of 1; the 8-ball lines are unchanged.
    const y7 = await log(p, "a", "a", D0, "The Royal", "9-ball", { brokeBy: "me" });
    const s = await standings(p);
    expect(s["9-ball"].breaks).toEqual({ you: { broke: 1, won: 1, breakAndDish: 0 }, rival: { broke: 0, won: 0, breakAndDish: 0 }, notRecorded: 0 });
    expect(s["8-ball"].breaks).toEqual(a);
    await deleteGame(db, p.a, p.id, y7.id);
    expect((await standings(p))["9-ball"].breaks.you.broke).toBe(0);
    expect(y).toHaveLength(6);
  });

  it("22.20 notes › 280 characters, seen by both, edited by", async () => {
    const { p, y } = await r13("W3");
    const note = `${"n".repeat(260)} Blair's 🎱 ok`;
    expect([...note].length).toBeLessThanOrEqual(280);
    expect((await edit(p, "a", y[1], { note })).ok).toBe(true);
    for (const viewer of [p.a, p.b]) {
      const row = (await listLatestGames(db, viewer, p.id, "8-ball", null)).find((game) => game.id === y[1])!;
      expect(row.note).toEqual({ text: note, editedBy: null });
      expect((await getStandings(db, viewer, p.id))!["8-ball"].last10.find((game) => game.id === y[1])).toMatchObject({ note, noteEditedBy: null });
    }
    // B changes one word: "edited by" B, as each player sees it.
    expect((await edit(p, "b", y[1], { note: note.replace("ok", "fine") })).ok).toBe(true);
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[1])?.note).toEqual({ text: note.replace("ok", "fine"), editedBy: "rival" });
    expect((await listLatestGames(db, p.b, p.id, "8-ball", null)).find((game) => game.id === y[1])?.note?.editedBy).toBe("you");
    // The game's own "edited by" belongs to winner, date, pub and the like, and is not set by a note.
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[1])?.editedBy).toBeNull();
    // 281 is refused with no change, and a game without a note has none.
    expect(await edit(p, "a", y[1], { note: "n".repeat(281) })).toEqual({ ok: false, problem: "invalid" });
    expect(await logGame(db, p.a, p.id, { winner: "me", gameType: "8-ball", playedOn: D0, note: "n".repeat(281), venueName: "A New Pub" }, NOW)).toEqual({ ok: false, problem: "invalid" });
    const { rows: pubs } = await db.query(`select 1 from venues where rivalry_id = $1 and name = 'A New Pub'`, [p.id]);
    expect(pubs).toHaveLength(0);
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[1])?.note?.text).toContain("fine");
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[0])?.note).toBeNull();
    // Editing the winner leaves the note, who broke and the rest alone; clearing the note takes it away.
    await edit(p, "a", y[1], { playedOn: D1 });
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[1])).toMatchObject({ brokeBy: "you", note: { editedBy: "rival" } });
    expect((await edit(p, "a", y[1], { note: "  " })).ok).toBe(true);
    expect((await listLatestGames(db, p.a, p.id, "8-ball", null)).find((game) => game.id === y[1])?.note).toBeNull();
  });
});

describe("22.27 22.28 live and privacy", () => {
  it("22.27 sync › the rival's next read shows rules, notes, breaks, nights, streaks and badges", async () => {
    const p = await pair("P1");
    const g = await log(p, "a", "a", D0, "The Royal");
    expect((await standings(p, "b"))["8-ball"].nights).toHaveLength(1);
    await saveHouseRules(db, p.a, p.id, { foul: "two_shots" });
    expect((await standings(p, "b")).houseRules.foul).toBe("two_shots");
    await edit(p, "a", g.id, { note: "hello", brokeBy: "me" });
    const last = (await standings(p, "b"))["8-ball"].last10[0];
    expect(last).toMatchObject({ note: "hello", broke: "rival" });
    await log(p, "a", "a", D0, "The Royal");
    expect((await standings(p, "b"))["8-ball"].streaks.current).toEqual({ side: "rival", length: 2 });
    expect((await log(p, "a", "a", D0, "The Royal")).badges).toEqual(["8-ball:streak:3:you"]);
    expect((await standings(p, "b"))["8-ball"].badges).toHaveLength(1);
  });

  it("22.28 access › nights, rules, notes and breaks are only for the two players", async () => {
    const p = await pair("P2");
    const g = await log(p, "a", "a", D0, "The Royal", "8-ball", { note: "secret note", brokeBy: "me" });
    await saveHouseRules(db, p.a, p.id, { ownRules: "secret rules" });
    const carl = await addPlayer(db, "Casey P2");
    const made = "00000000-0000-4000-8000-000000000000";
    expect(await getStandings(db, carl, p.id)).toBeNull();
    expect(await getStandings(db, carl, made)).toBeNull();
    expect(await getStandings(db, carl, "not-an-id")).toBeNull();
    expect(await getHouseRules(db, carl, p.id)).toBeNull();
    expect(await getRivalry(db, carl, p.id)).toBeNull();
    expect(await listLatestGames(db, carl, p.id, "8-ball", null)).toEqual([]);
    // Writes: not found, whatever they hold, and nothing changes.
    expect(await saveHouseRules(db, carl, p.id, { ownRules: "mine" })).toEqual({ ok: false, problem: "not-found" });
    expect(await saveHouseRules(db, carl, p.id, { foul: "nonsense" })).toEqual({ ok: false, problem: "not-found" });
    expect(await editGame(db, carl, p.id, g.id, { winner: "me", gameType: "8-ball", playedOn: D0, note: "hacked", brokeBy: "rival" }, NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await logGame(db, carl, p.id, { winner: "me", gameType: "8-ball", playedOn: D0, note: "x" }, NOW)).toEqual({ ok: false, problem: "not-found" });
    const after = (await listLatestGames(db, p.a, p.id, "8-ball", null))[0];
    expect(after).toMatchObject({ note: { text: "secret note" }, brokeBy: "you" });
    expect((await getHouseRules(db, p.b, p.id))?.ownRules).toBe("secret rules");
    // A deleted rivalry is not found by anyone.
    await deleteRivalry(db, p.a, p.id, {});
    expect(await getStandings(db, p.b, p.id)).toBeNull();
    expect(await getHouseRules(db, p.a, p.id)).toBeNull();
  });
});

describe("22.36 the repository", () => {
  const root = join(import.meta.dirname, "..", "..");

  it("22.36 repository › migration 0005 only adds", () => {
    const sql = readFileSync(join(root, "db/migrations/0005_nights_and_rules.sql"), "utf8").replace(/--.*$/gm, "");
    expect(sql).not.toMatch(/\b(drop|truncate|delete\s+from|rename|set\s+not\s+null)\b/i);
    expect(sql).not.toMatch(/^\s*update\b/im);
    for (const statement of sql.match(/alter table [^;]*;/gi) ?? []) expect(statement).toMatch(/add (column|constraint)/i);
  });

  it("22.36 repository › migration 0005 runs on existing data and changes no score or game", async () => {
    // A database as it is before this version: migrations 0001 to 0004 and games with a typed score and a reset.
    const earlier = mkdtempSync(join(tmpdir(), "pst2-migrations-"));
    for (const file of readdirSync(migrationsDir).filter((name) => name < "0005")) copyFileSync(join(migrationsDir, file), join(earlier, file));
    const pg = new PGlite();
    const old: Db = {
      async query<Row>(text: string, params?: unknown[]) {
        if (params) return { rows: (await pg.query<Row>(text, params)).rows };
        return { rows: ((await pg.exec(text)).at(-1)?.rows ?? []) as Row[] };
      },
    };
    await migrate(old, earlier);
    const a = await addPlayer(old, "Alex M");
    const b = await addPlayer(old, "Blair M");
    const { rivalryId, token } = (await startRivalry(old, a, "Blair"))!;
    await joinByInvite(old, b, token);
    // Written as plain rows: this version's own code needs the new columns, which the database doesn't have yet.
    const { rows: venue } = await old.query<{ id: string }>(`insert into venues (rivalry_id, name) values ($1, 'The Royal') returning id`, [rivalryId]);
    for (const [seat, type, pub] of [[1, "8-ball", venue[0].id], [2, "8-ball", venue[0].id], [1, "9-ball", null]] as const) {
      await old.query(`insert into games (rivalry_id, played_on, game_type, winner_seat, venue_id, created_by) values ($1, $2, $3, $4, $5, $6)`, [rivalryId, D0, type, seat, pub, a]);
    }
    await setTypedScore(old, a, rivalryId, { gameType: "8-ball", you: 12, rival: 9 });
    const record = async () =>
      JSON.stringify([
        await getBreakdown(old, a, rivalryId, "8-ball"),
        await getBreakdown(old, b, rivalryId, "9-ball"),
        (await old.query(`select id, played_on, game_type, winner_seat, venue_id, won_by, deleted_at from games order by id`)).rows,
      ]);
    const before = await record();
    const applied = await migrate(old);
    expect(applied).toEqual(["0005_nights_and_rules.sql"]);
    expect(await record()).toBe(before);
    expect(await migrate(old)).toEqual([]);
    const rows = await listLatestGames(old, a, rivalryId, "8-ball", null);
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.brokeBy === null && !row.breakAndDish && row.note === null)).toBe(true);
    expect((await getHouseRules(old, a, rivalryId))?.set).toBe(false);
  });

  it("22.36 repository › PST-2.md holds the PST-2 section, and each step this part covers has a test named with its number", () => {
    const script = readFileSync(join(root, "docs/test-scripts/PST-2.md"), "utf8");
    expect(script).toContain("## PST-2: nights and bragging rights (N1 to N28)");
    const here = readFileSync(join(root, "tests/unit/pst2.test.ts"), "utf8");
    const covered = ["22.1", "22.2", "22.3", "22.4", "22.5", "22.6", "22.7", "22.8", "22.9", "22.10", "22.11", "22.12", "22.13", "22.14", "22.15", "22.16", "22.17", "22.18", "22.19", "22.20", "22.27", "22.28"];
    for (const step of covered) {
      expect(script, step).toMatch(new RegExp(`\\*\\*${step.replace(".", "\\.")}\\*\\*`));
      expect(here, step).toMatch(new RegExp(`it\\("${step.replace(".", "\\.")} `));
    }
  });
});
