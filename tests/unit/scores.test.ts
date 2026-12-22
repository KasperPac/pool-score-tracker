import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { GAME_TYPES, wonByCodes, type WonBy } from "../../lib/game-options.ts";
import { logGame } from "../../lib/games.ts";
import { getBreakdown } from "../../lib/scores.ts";
import { joinByInvite, startRivalry } from "../../lib/rivalries.ts";
import { addPlayer } from "../helpers/pglite.ts";

// Checks 6 and 7 of docs/test-scripts/PST-1.md: "score › overall, by venue and by won-by from a known game set",
// "score › a 9-ball game counts only in the 9-ball view", "score › each view's won-by breakdown uses its own list",
// "score › empty, single and 200-game rivalries".

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

const NOW = new Date("2026-12-21T10:00:00Z");
const PLAYED = "2026-12-21";
const wins = (rows: { code: WonBy; you: number; rival: number }[]) => Object.fromEntries(rows.map((row) => [row.code, [row.you, row.rival]]));

/** Alex (A) and Blair (B) in a joined rivalry, with the script's R1 game table. `last` stops the table early. */
async function r1(last: number) {
  const a = await addPlayer(db, `Alex ${Math.random()}`);
  const b = await addPlayer(db, `Blair ${Math.random()}`);
  const { rivalryId, token } = (await startRivalry(db, a, "Blair"))!;
  const as = (viewer: string, winner: "A" | "B") => ((viewer === a) === (winner === "A") ? "me" : "rival");
  const table: [string, "A" | "B", string, string, string, WonBy][] = [
    // logged by, winner, venue, type, (unused), won by
    ["A", "A", "The Royal", "8-ball", "", "clean_black"],
    ["A", "B", "The Royal", "8-ball", "", "black_potted_early"],
    ["B", "A", "Kings Cue", "8-ball", "", "foul_on_black"],
    ["B", "A", "The Royal", "8-ball", "", "clean_black"],
    ["A", "B", "Kings Cue", "8-ball", "", "conceded"],
    ["A", "A", "the royal", "8-ball", "", "other"],
    ["B", "B", "Kings Cue", "9-ball", "", "sank_nine"],
  ];
  for (const [index, [by, winner, venue, type, , wonBy]] of table.slice(0, last).entries()) {
    if (index === 2) await joinByInvite(db, b, token); // G1 and G2 are logged before B joins
    const viewer = by === "A" ? a : b;
    const result = await logGame(db, viewer, rivalryId, { winner: as(viewer, winner), gameType: type, wonBy, venueName: venue, playedOn: PLAYED }, NOW);
    expect(result.ok, `G${index + 1}`).toBe(true);
  }
  return { a, b, rivalryId };
}

describe("the score breakdown (check 6)", () => {
  it("6.1 gets the script's numbers from G1 to G6, for each player, as each of them sees them", async () => {
    const { a, b, rivalryId } = await r1(6);

    const forA = await getBreakdown(db, a, rivalryId, "8-ball");
    expect(forA.overall).toEqual({ you: 4, rival: 2, games: 6 });
    expect(forA.venues.map((v) => [v.name, v.you, v.rival])).toEqual([["The Royal", 3, 1], ["Kings Cue", 1, 1]]);
    expect(wins(forA.wonBy)).toEqual({
      clean_black: [2, 0],
      black_potted_early: [0, 1],
      foul_on_black: [1, 0],
      conceded: [0, 1],
      other: [1, 0],
    });

    const forB = await getBreakdown(db, b, rivalryId, "8-ball");
    expect(forB.overall).toEqual({ you: 2, rival: 4, games: 6 });
    expect(forB.venues.map((v) => [v.name, v.you, v.rival])).toEqual([["The Royal", 1, 3], ["Kings Cue", 1, 1]]);
    expect(wins(forB.wonBy)).toEqual({
      clean_black: [0, 2],
      black_potted_early: [1, 0],
      foul_on_black: [0, 1],
      conceded: [1, 0],
      other: [0, 1],
    });
  });

  it("7.1 lists all five ways of winning in the sheet's order, zeros included", async () => {
    const { a, rivalryId } = await r1(1);
    const breakdown = await getBreakdown(db, a, rivalryId, "8-ball");
    expect(breakdown.wonBy.map((w) => w.code)).toEqual(wonByCodes("8-ball"));
    expect(breakdown.wonBy.map((w) => w.label)).toEqual(["Clean black", "Black potted early", "Foul on the black", "Conceded", "Other"]);
  });
});

describe("8-ball and 9-ball are counted apart (check 7)", () => {
  it("7.1 counts G7 in the 9-ball view only, and G1 to G6 in the 8-ball view only", async () => {
    const { a, b, rivalryId } = await r1(7);

    const eight = await getBreakdown(db, a, rivalryId, "8-ball");
    expect(eight.overall).toEqual({ you: 4, rival: 2, games: 6 }); // G7 is not here

    const nine = await getBreakdown(db, a, rivalryId, "9-ball");
    expect(nine.overall).toEqual({ you: 0, rival: 1, games: 1 }); // G1 to G6 are not here
    expect(nine.venues.map((v) => [v.name, v.you, v.rival])).toEqual([["Kings Cue", 0, 1]]); // The Royal has no 9-ball wins
    expect(wins(nine.wonBy)).toEqual({ sank_nine: [0, 1], nine_on_break: [0, 0], three_fouls: [0, 0], conceded: [0, 0], other: [0, 0] });
    expect(await getBreakdown(db, b, rivalryId, "9-ball")).toMatchObject({ overall: { you: 1, rival: 0 } });
  });

  it("has no games in the 9-ball view before G7", async () => {
    const { a, rivalryId } = await r1(6);
    expect((await getBreakdown(db, a, rivalryId, "9-ball")).overall).toEqual({ you: 0, rival: 0, games: 0 });
    expect((await getBreakdown(db, a, rivalryId, "9-ball")).venues).toEqual([]);
  });

  it("counts a 9-ball game in the 9-ball view only, the reverse as well, and each view lists only its own ways", async () => {
    const { a, rivalryId } = await r1(0);
    await logGame(db, a, rivalryId, { winner: "me", gameType: "9-ball", wonBy: "nine_on_break", venueName: "The Royal", playedOn: PLAYED }, NOW);
    expect((await getBreakdown(db, a, rivalryId, "8-ball")).overall.games).toBe(0);
    expect((await getBreakdown(db, a, rivalryId, "9-ball")).overall).toEqual({ you: 1, rival: 0, games: 1 });
    await logGame(db, a, rivalryId, { winner: "rival", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: PLAYED }, NOW);
    expect((await getBreakdown(db, a, rivalryId, "8-ball")).overall).toEqual({ you: 0, rival: 1, games: 1 });
    expect((await getBreakdown(db, a, rivalryId, "9-ball")).overall.games).toBe(1);
    for (const type of GAME_TYPES) expect((await getBreakdown(db, a, rivalryId, type)).wonBy.map((w) => w.code)).toEqual(wonByCodes(type));
  });
});

describe("who can see the numbers (check 12)", () => {
  it("gives a player who isn't in the rivalry nothing: zeros, no venues, and every way at 0", async () => {
    const { rivalryId } = await r1(7);
    const casey = await addPlayer(db, `Casey ${Math.random()}`);
    for (const type of GAME_TYPES) {
      const seen = await getBreakdown(db, casey, rivalryId, type);
      expect(seen.overall).toEqual({ you: 0, rival: 0, games: 0 });
      expect(seen.venues).toEqual([]);
      expect(seen.wonBy.every((w) => w.you === 0 && w.rival === 0)).toBe(true);
    }
  });

  it("gives nothing for an address that isn't an id", async () => {
    const casey = await addPlayer(db, `Casey ${Math.random()}`);
    expect((await getBreakdown(db, casey, "not-an-id", "8-ball")).overall.games).toBe(0);
  });
});

describe("empty, single and 200-game rivalries", () => {
  it("6.3 shows zeros for a rivalry with no games, and the one game for a rivalry with one", async () => {
    const { a, rivalryId } = await r1(0);
    expect((await getBreakdown(db, a, rivalryId, "8-ball")).overall).toEqual({ you: 0, rival: 0, games: 0 });
    await logGame(db, a, rivalryId, { winner: "me", gameType: "8-ball", wonBy: "conceded", venueName: "The Royal", playedOn: PLAYED }, NOW);
    const one = await getBreakdown(db, a, rivalryId, "8-ball");
    expect(one.overall).toEqual({ you: 1, rival: 0, games: 1 });
    expect(wins(one.wonBy).conceded).toEqual([1, 0]);
  });

  it("6.3 counts every game of 200 across venues, every way and both types, with no page-size cut-off", async () => {
    const { a, rivalryId } = await r1(0);
    const expected = { "8-ball": { you: 0, rival: 0 }, "9-ball": { you: 0, rival: 0 } };
    const byVenue = new Map<string, [number, number]>();
    for (let i = 0; i < 200; i += 1) {
      const type = GAME_TYPES[i % 2];
      const codes = wonByCodes(type);
      const mine = i % 3 !== 0;
      const venue = `Venue ${i % 10}`;
      const result = await logGame(db, a, rivalryId, { winner: mine ? "me" : "rival", gameType: type, wonBy: codes[i % 5], venueName: venue, playedOn: PLAYED }, NOW);
      expect(result.ok).toBe(true);
      expected[type][mine ? "you" : "rival"] += 1;
      if (type === "8-ball") {
        const row = byVenue.get(venue) ?? [0, 0];
        row[mine ? 0 : 1] += 1;
        byVenue.set(venue, row);
      }
    }
    for (const type of GAME_TYPES) {
      const seen = await getBreakdown(db, a, rivalryId, type);
      expect(seen.overall).toEqual({ ...expected[type], games: 100 });
      expect(seen.wonBy.reduce((sum, w) => sum + w.you + w.rival, 0)).toBe(100);
      expect(seen.venues.reduce((sum, v) => sum + v.you + v.rival, 0)).toBe(100);
    }
    const eight = await getBreakdown(db, a, rivalryId, "8-ball");
    expect(eight.venues).toHaveLength(5); // even games are 8-ball, so only the even-numbered venues
    expect(Object.fromEntries(eight.venues.map((v) => [v.name, [v.you, v.rival]]))).toEqual(Object.fromEntries(byVenue));
  });
});
