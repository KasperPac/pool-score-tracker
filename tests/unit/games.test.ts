import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { deleteGame, editGame, getScore, listLatestGames, listVenues, logGame, parsePlayedOn, undoDeleteGame } from "../../lib/games.ts";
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
  it("2.1a logs a game before the rival has joined, then shows it to the rival once they join", async () => {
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
  it("4.1 offers a typed venue next time, the last used first", async () => {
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

  it("11.2 keeps each rivalry's venues to itself", async () => {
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

describe("a retried save never logs a game twice (the save key)", () => {
  const key = "4a1f0f0e-3b1e-4c2a-9a55-0c2f5d6b7e81";

  it("answers a repeat of the same key with the game already saved", async () => {
    const alex = await addPlayer(db, "Alex K");
    const { rivalryId } = await rivalry(alex);
    const first = await logGame(db, alex, rivalryId, game({ saveKey: key }), NOW);
    const again = await logGame(db, alex, rivalryId, game({ saveKey: key }), NOW);
    expect(first.ok && again.ok && first.gameId === again.gameId).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
  });

  it("stores one game when two copies arrive together", async () => {
    const alex = await addPlayer(db, "Alex P");
    const { rivalryId } = await rivalry(alex);
    const other = "5b2f1a1f-4c2f-4d3b-8b66-1d3a6e7c8f92";
    const [a, b] = await Promise.all([logGame(db, alex, rivalryId, game({ saveKey: other }), NOW), logGame(db, alex, rivalryId, game({ saveKey: other }), NOW)]);
    expect(a.ok && b.ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
  });

  it("treats a new key, or no key, as a new game, and refuses a key that is not a uuid", async () => {
    const alex = await addPlayer(db, "Alex N");
    const { rivalryId } = await rivalry(alex);
    await logGame(db, alex, rivalryId, game({ saveKey: key }), NOW);
    await logGame(db, alex, rivalryId, game({ saveKey: "6c3a2b2a-5d3a-4e4c-9c77-2e4b7f8d9aa3" }), NOW);
    await logGame(db, alex, rivalryId, game(), NOW);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 3 });
    expect(await logGame(db, alex, rivalryId, game({ saveKey: "not-a-key" }), NOW)).toEqual({ ok: false, problem: "invalid" });
  });

  it("never lets another player's key (or one sent to another rivalry) answer with someone else's game", async () => {
    const alex = await addPlayer(db, "Alex X");
    const casey = await addPlayer(db, "Casey X");
    const { rivalryId } = await rivalry(alex);
    const { rivalryId: caseys } = await rivalry(casey);
    await logGame(db, alex, rivalryId, game({ saveKey: key }), NOW);
    expect(await logGame(db, casey, rivalryId, game({ saveKey: key }), NOW)).toEqual({ ok: false, problem: "not-found" });
    expect((await logGame(db, casey, caseys, game({ saveKey: key }), NOW)).ok).toBe(true);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
  });
});

describe("either player can edit a game (check 9)", () => {
  async function pair(label: string) {
    const alex = await addPlayer(db, `Alex ${label}`);
    const blair = await addPlayer(db, `Blair ${label}`);
    const { rivalryId, token } = await rivalry(alex);
    await joinByInvite(db, blair, token);
    const logged = await logGame(db, alex, rivalryId, game(), NOW);
    if (!logged.ok) throw new Error("setup");
    return { alex, blair, rivalryId, gameId: logged.gameId, venueId: logged.venueId };
  }

  it("changes the winner: scores move, and the game says who edited it, from each side", async () => {
    const { alex, blair, rivalryId, gameId } = await pair("ew");
    expect(await editGame(db, blair, rivalryId, gameId, game({ winner: "me" }), NOW)).toEqual({ ok: true, gameId });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 0, rival: 1, games: 1 });
    expect(await getScore(db, blair, rivalryId, "8-ball")).toEqual({ you: 1, rival: 0, games: 1 });
    expect((await listLatestGames(db, blair, rivalryId, "8-ball", 5))[0]).toMatchObject({ editedBy: "you", viewerWon: true, loggedBy: "rival" });
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", 5))[0]).toMatchObject({ editedBy: "rival", viewerWon: false, loggedBy: "you" });
  });

  it("8.1 changes the venue, type, won-by and date", async () => {
    const { alex, rivalryId, gameId } = await pair("ev");
    await editGame(db, alex, rivalryId, gameId, game({ venueName: "Kings Cue", gameType: "9-ball", wonBy: "sank_nine", playedOn: "2026-12-18" }), NOW);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 0 });
    expect(await listLatestGames(db, alex, rivalryId, "9-ball", 5)).toMatchObject([{ venueName: "Kings Cue", wonBy: "sank_nine", playedOn: "2026-12-18", editedBy: "you" }]);
  });

  it("leaves an unchanged save unmarked, and refuses a won-by from the other type", async () => {
    const { alex, rivalryId, gameId, venueId } = await pair("eu");
    expect((await editGame(db, alex, rivalryId, gameId, game({ venueId, venueName: undefined }), NOW)).ok).toBe(true);
    expect((await listLatestGames(db, alex, rivalryId, "8-ball", 5))[0].editedBy).toBeNull();
    expect(await editGame(db, alex, rivalryId, gameId, game({ gameType: "9-ball" }), NOW)).toEqual({ ok: false, problem: "invalid" });
    expect(await editGame(db, alex, rivalryId, gameId, game({ playedOn: "2099-01-01" }), NOW)).toEqual({ ok: false, problem: "invalid" });
  });

  it("refuses a non-member, a deleted game and a game of another rivalry, and changes nothing", async () => {
    const { alex, rivalryId, gameId } = await pair("en");
    const casey = await addPlayer(db, "Casey en");
    expect(await editGame(db, casey, rivalryId, gameId, game({ winner: "rival" }), NOW)).toEqual({ ok: false, problem: "not-found" });
    const { rivalryId: other } = await rivalry(alex);
    expect(await editGame(db, alex, other, gameId, game({ winner: "rival" }), NOW)).toEqual({ ok: false, problem: "not-found" });
    await db.query(`update games set deleted_at = now(), deleted_by = $1 where id = $2`, [alex, gameId]);
    expect(await editGame(db, alex, rivalryId, gameId, game({ winner: "rival" }), NOW)).toEqual({ ok: false, problem: "not-found" });
    await db.query(`update games set deleted_at = null, deleted_by = null where id = $1`, [gameId]);
    expect(await getScore(db, alex, rivalryId, "8-ball")).toEqual({ you: 1, rival: 0, games: 1 });
    expect(await editGame(db, alex, rivalryId, "nope", game(), NOW)).toEqual({ ok: false, problem: "not-found" });
  });
});

describe("either player can delete a game, and undo it (check 10)", () => {
  async function pair(label: string) {
    const alex = await addPlayer(db, `Alex ${label}`);
    const blair = await addPlayer(db, `Blair ${label}`);
    const { rivalryId, token } = await rivalry(alex);
    await joinByInvite(db, blair, token);
    const first = await logGame(db, alex, rivalryId, game(), NOW);
    const second = await logGame(db, alex, rivalryId, game({ winner: "rival", venueName: "Kings Cue", wonBy: "other", playedOn: "2026-12-18" }), NOW);
    if (!first.ok || !second.ok) throw new Error("setup");
    return { alex, blair, rivalryId, first: first.gameId, second: second.gameId };
  }

  it("a delete by either player leaves both lists and every score; undo brings the same game back", async () => {
    const { alex, blair, rivalryId, second } = await pair("d1");
    const before = await listLatestGames(db, alex, rivalryId, "8-ball", 10);
    expect(await deleteGame(db, blair, rivalryId, second)).toEqual({ ok: true });
    for (const viewer of [alex, blair]) {
      expect((await listLatestGames(db, viewer, rivalryId, "8-ball", 10)).map((row) => row.id)).not.toContain(second);
      expect(await getScore(db, viewer, rivalryId, "8-ball")).toMatchObject({ games: 1 });
    }
    expect((await listVenues(db, alex, rivalryId)).length).toBe(2);
    expect(await undoDeleteGame(db, blair, rivalryId, second)).toEqual({ ok: true });
    expect(await listLatestGames(db, alex, rivalryId, "8-ball", 10)).toEqual(before);
    expect(await getScore(db, blair, rivalryId, "8-ball")).toMatchObject({ games: 2 });
  });

  it("refuses a second delete, an undo of a game that isn't deleted, and an undo by the other player", async () => {
    const { alex, blair, rivalryId, first } = await pair("d2");
    expect(await undoDeleteGame(db, alex, rivalryId, first)).toEqual({ ok: false, problem: "not-found" });
    expect(await deleteGame(db, alex, rivalryId, first)).toEqual({ ok: true });
    expect(await deleteGame(db, alex, rivalryId, first)).toEqual({ ok: false, problem: "not-found" });
    expect(await undoDeleteGame(db, blair, rivalryId, first)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
  });

  it("a non-member can't delete or undo, and a bad id is not found", async () => {
    const { alex, rivalryId, first, second } = await pair("d3");
    const casey = await addPlayer(db, "Casey d3");
    expect(await deleteGame(db, casey, rivalryId, first)).toEqual({ ok: false, problem: "not-found" });
    await deleteGame(db, alex, rivalryId, second);
    expect(await undoDeleteGame(db, casey, rivalryId, second)).toEqual({ ok: false, problem: "not-found" });
    expect(await getScore(db, alex, rivalryId, "8-ball")).toMatchObject({ games: 1 });
    expect(await deleteGame(db, alex, rivalryId, "not-an-id")).toEqual({ ok: false, problem: "not-found" });
    // A game of another rivalry can't be reached through this one.
    const { rivalryId: other } = await rivalry(alex);
    expect(await deleteGame(db, alex, other, first)).toEqual({ ok: false, problem: "not-found" });
  });
});
