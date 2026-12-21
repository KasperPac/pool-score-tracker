import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { getScore, listLatestGames, listVenues, logGame, parsePlayedOn } from "../../lib/games.ts";
import { joinByInvite, startRivalry } from "../../lib/rivalries.ts";
import { addPlayer } from "../helpers/pglite.ts";

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

const NOW = new Date("2026-12-21T10:00:00Z");
const game = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: "2026-12-21", ...over });

async function rivalry(starter: string) {
  return (await startRivalry(db, starter, "Blair"))!;
}

describe("either player can log a game, before and after the rival joins (checks 2 and 8)", () => {
  it("logs a game before the rival has joined, then shows it to the rival once they join", async () => {
    const alex = await addPlayer(db, "Alex L");
    const blair = await addPlayer(db, "Blair L");
    const { rivalryId, token } = await rivalry(alex);

    const first = await logGame(db, alex, rivalryId, game(), NOW);
    expect(first.ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 1, rival: 0, games: 1 });

    await joinByInvite(db, blair, token);
    // From Blair's side the same game is Alex's win, and Blair can log one too.
    expect(await getScore(db, blair, rivalryId, "8-ball")).toEqual({ you: 0, rival: 1, games: 1 });
    expect((await logGame(db, blair, rivalryId, game({ winner: "me", venueName: "Kings Cue", wonBy: "other" }), NOW)).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 1, rival: 1, games: 2 });
    expect(await getScore(db, blair, rivalryId, "8-ball")).toEqual({ you: 1, rival: 1, games: 2 });
  });

  it("records who won from either side's point of view", async () => {
    const alex = await addPlayer(db, "Alex W");
    const blair = await addPlayer(db, "Blair W");
    const { rivalryId, token } = await rivalry(alex);
    await joinByInvite(db, blair, token);
    await logGame(db, alex, rivalryId, game({ winner: "rival" }), NOW); // Blair won
    await logGame(db, blair, rivalryId, game({ winner: "rival" }), NOW); // Alex won
    await logGame(db, blair, rivalryId, game({ winner: "rival" }), NOW); // Alex won
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ you: 2, rival: 1 });
    expect(await getScore(db, blair, rivalryId, "8-ball")).toMatchObject({ you: 1, rival: 2 });
    const seen = await listLatestGames(db, blair, rivalryId, "8-ball", 10);
    expect(seen.map((row) => row.viewerWon)).toEqual([false, false, true]);
  });

  it("keeps 8-ball and 9-ball apart", async () => {
    const alex = await addPlayer(db, "Alex T");
    const { rivalryId } = await rivalry(alex);
    await logGame(db, alex, rivalryId, game(), NOW);
    await logGame(db, alex, rivalryId, game({ gameType: "9-ball", wonBy: "sank_nine" }), NOW);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
    expect(await getScore(db, alex, rivalryId, "9-ball")).toMatchObject({ games: 1 });
    expect((await listLatestGames(db, alex, rivalryId, "9-ball", 5)).map((row) => row.wonBy)).toEqual(["sank_nine"]);
  });
});

describe("a player outside the rivalry can't log or read (access rule)", () => {
  it("looks the same as a rivalry that doesn't exist, and writes nothing", async () => {
    const alex = await addPlayer(db, "Alex A");
    const casey = await addPlayer(db, "Casey A");
    const { rivalryId } = await rivalry(alex);
    await logGame(db, alex, rivalryId, game(), NOW);
    expect(await logGame(db, casey, rivalryId, game(), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await logGame(db, alex, "00000000-0000-0000-0000-000000000000", game(), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await logGame(db, alex, "not-an-id", game(), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, casey, rivalryId, "8-ball")).toEqual({ you: 0, rival: 0, games: 0 });
    expect(await listLatestGames(db, casey, rivalryId, "8-ball", 10)).toEqual([]);
    expect(await listVenues(db, casey, rivalryId)).toEqual([]);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
  });

  it("refuses a venue from another rivalry", async () => {
    const alex = await addPlayer(db, "Alex V");
    const one = await rivalry(alex);
    const two = await rivalry(alex);
    const made = await logGame(db, alex, one.rivalryId, game(), NOW);
    if (!made.ok) throw new Error("setup failed");
    const crossed = await logGame(db, alex, two.rivalryId, { ...game(), venueName: undefined, venueId: made.venueId }, NOW);
    expect(crossed).toEqual({ ok: false, problem: "invalid" });
    expect(await listVenues(db, alex, two.rivalryId)).toEqual([]);
  });
});

describe("venues are typed once per rivalry and offered again (check 4)", () => {
  it("offers a typed venue next time, the last used first", async () => {
    const alex = await addPlayer(db, "Alex Q");
    const { rivalryId } = await rivalry(alex);
    expect(await listVenues(db, alex, rivalryId)).toEqual([]);
    await logGame(db, alex, rivalryId, game({ venueName: "The Royal" }), NOW);
    await logGame(db, alex, rivalryId, game({ venueName: "Kings Cue" }), NOW);
    expect((await listVenues(db, alex, rivalryId)).map((venue) => venue.name)).toEqual(["Kings Cue", "The Royal"]);
    const royal = (await listVenues(db, alex, rivalryId)).find((venue) => venue.name === "The Royal")!;
    await logGame(db, alex, rivalryId, { ...game(), venueName: undefined, venueId: royal.id }, NOW);
    expect((await listVenues(db, alex, rivalryId)).map((venue) => venue.name)).toEqual(["The Royal", "Kings Cue"]);
  });

  it("doesn't add a second venue for capitals or spacing", async () => {
    const alex = await addPlayer(db, "Alex C");
    const { rivalryId } = await rivalry(alex);
    await logGame(db, alex, rivalryId, game({ venueName: "The Royal" }), NOW);
    for (const typed of ["the royal", "THE ROYAL", " The Royal ", "The    Royal"]) {
      const result = await logGame(db, alex, rivalryId, game({ venueName: typed }), NOW);
      expect(result.ok, typed).toBe(true);
    }
    const venues = await listVenues(db, alex, rivalryId);
    expect(venues.map((venue) => venue.name)).toEqual(["The Royal"]);
    const games = await listLatestGames(db, alex, rivalryId, "8-ball", 10);
    expect(games).toHaveLength(5);
    expect(new Set(games.map((row) => row.venueName))).toEqual(new Set(["The Royal"]));
  });

  it("keeps each rivalry's venues to itself", async () => {
    const alex = await addPlayer(db, "Alex S");
    const one = await rivalry(alex);
    const two = await rivalry(alex);
    await logGame(db, alex, one.rivalryId, game({ venueName: "The Royal" }), NOW);
    expect(await listVenues(db, alex, two.rivalryId)).toEqual([]);
    expect((await logGame(db, alex, two.rivalryId, game({ venueName: "the royal" }), NOW)).ok).toBe(true);
    expect((await listVenues(db, alex, two.rivalryId)).map((venue) => venue.name)).toEqual(["the royal"]);
  });

  it("shows odd characters exactly as typed", async () => {
    const alex = await addPlayer(db, "Alex E");
    const { rivalryId } = await rivalry(alex);
    const name = "O'Malley's Bar & Café";
    await logGame(db, alex, rivalryId, game({ venueName: name }), NOW);
    expect((await listVenues(db, alex, rivalryId)).map((venue) => venue.name)).toEqual([name]);
  });
});

describe("what a game must have (check 3, required fields)", () => {
  it("refuses a missing or unknown winner, type, way of winning, venue or date, and saves nothing", async () => {
    const alex = await addPlayer(db, "Alex R");
    const { rivalryId } = await rivalry(alex);
    const bad = [
      game({ winner: undefined }),
      game({ winner: "both" }),
      game({ gameType: "snooker" }),
      game({ wonBy: undefined }),
      game({ wonBy: "sank_nine" }), // a 9-ball way in an 8-ball game
      game({ gameType: "9-ball", wonBy: "clean_black" }),
      game({ venueName: "" }),
      game({ venueName: "   " }),
      game({ venueName: "x".repeat(81) }),
      game({ venueName: undefined }),
      game({ venueName: undefined, venueId: "nope" }),
      game({ playedOn: "yesterday" }),
      game({ playedOn: "2026-02-30" }),
      game({ playedOn: undefined }),
    ];
    for (const input of bad) expect(await logGame(db, alex, rivalryId, input, NOW), JSON.stringify(input)).toEqual({ ok: false, problem: "invalid" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 0 });
    expect(await listVenues(db, alex, rivalryId)).toEqual([]);
  });

  it("takes today, an earlier day, and a phone that is a day ahead, but not later", () => {
    expect(parsePlayedOn("2026-12-21", NOW)).toBe("2026-12-21");
    expect(parsePlayedOn("2026-12-18", NOW)).toBe("2026-12-18");
    expect(parsePlayedOn("2026-12-22", NOW)).toBe("2026-12-22");
    expect(parsePlayedOn("2026-12-23", NOW)).toBeNull();
    expect(parsePlayedOn("1999-01-01", NOW)).toBeNull();
    expect(parsePlayedOn(20261221, NOW)).toBeNull();
  });

  it("lists a game under the day it was played", async () => {
    const alex = await addPlayer(db, "Alex D");
    const { rivalryId } = await rivalry(alex);
    await logGame(db, alex, rivalryId, game({ playedOn: "2026-12-18" }), NOW);
    await logGame(db, alex, rivalryId, game({ playedOn: "2026-12-21", wonBy: "other" }), NOW);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", 10)).map((row) => row.playedOn)).toEqual(["2026-12-21", "2026-12-18"]);
  });
});
