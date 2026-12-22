import { describe, expect, it } from "vitest";
import { withGames, withoutGames, type AddedGame, type Breakdown, type RemovedGame } from "../../lib/scores.ts";

// Step 10.1: a deleted game leaves the list and every number at once, before the server's answer arrives.

const breakdown: Breakdown = {
  overall: { you: 3, rival: 2, games: 5 },
  venues: [
    { venueId: "royal", name: "The Royal", you: 2, rival: 1 },
    { venueId: "kings", name: "Kings Cue", you: 1, rival: 1 },
  ],
  wonBy: [
    { code: "clean_black", label: "Clean black", you: 3, rival: 1 },
    { code: "black_potted_early", label: "Potted the black early", you: 0, rival: 1 },
  ],
  venueNone: { you: 0, rival: 0 },
  wonByNone: { you: 0, rival: 0 },
  typedIn: { you: 0, rival: 0 },
};
const gone = (over: Partial<RemovedGame> = {}): RemovedGame => ({ gameId: "g", gameType: "8-ball", winner: "rival", venueId: "royal", wonBy: "black_potted_early", ...over });

describe("withoutGames", () => {
  it("takes the game out of the overall score, its venue and its way of winning", () => {
    const result = withoutGames(breakdown, [gone()], "8-ball");
    expect(result.overall).toEqual({ you: 3, rival: 1, games: 4 });
    expect(result.venues[0]).toMatchObject({ venueId: "royal", you: 2, rival: 0 });
    expect(result.wonBy[1]).toMatchObject({ you: 0, rival: 0 });
    expect(breakdown.overall.games).toBe(5); // the input is left alone
  });

  it("drops a venue with no games left, and never goes below zero", () => {
    const result = withoutGames(breakdown, [gone({ winner: "me", venueId: "kings", wonBy: "clean_black" }), gone({ gameId: "h", venueId: "kings", wonBy: "black_potted_early" })], "8-ball");
    expect(result.venues.map((venue) => venue.venueId)).toEqual(["royal"]);
    expect(result.wonBy.every((way) => way.you >= 0 && way.rival >= 0)).toBe(true);
  });

  it("ignores games of the other type, and returns the same object when nothing is removed", () => {
    expect(withoutGames(breakdown, [gone({ gameType: "9-ball" })], "8-ball")).toBe(breakdown);
    expect(withoutGames(breakdown, [], "8-ball")).toBe(breakdown);
  });
});

// PST-1b: a one-tap game is counted on the page before the save returns, with no pub and no way of winning.
const tapped = (over: Partial<AddedGame> = {}): AddedGame => ({ gameType: "8-ball", winner: "me", venueId: null, venueName: null, wonBy: null, ...over });

describe("withGames", () => {
  it("counts a game with no details in the overall score and under Not recorded, keeping every list adding up", () => {
    const result = withGames(breakdown, [tapped()], "8-ball");
    expect(result.overall).toEqual({ you: 4, rival: 2, games: 6 });
    expect(result.venueNone).toEqual({ you: 1, rival: 0 });
    expect(result.wonByNone).toEqual({ you: 1, rival: 0 });
    expect(result.venues.reduce((n, venue) => n + venue.you + venue.rival, 0) + result.venueNone.you + result.venueNone.rival).toBe(result.overall.games);
    expect(result.wonBy.reduce((n, way) => n + way.you + way.rival, 0) + result.wonByNone.you + result.wonByNone.rival).toBe(result.overall.games);
    expect(breakdown.overall.games).toBe(5); // the input is left alone
  });

  it("moves a game out of Not recorded as its details are chosen", () => {
    const result = withGames(breakdown, [tapped({ winner: "rival", venueId: "kings", wonBy: "clean_black" })], "8-ball");
    expect(result.venues[1]).toMatchObject({ venueId: "kings", you: 1, rival: 2 });
    expect(result.wonBy[0]).toMatchObject({ you: 3, rival: 2 });
    expect(result.venueNone).toEqual({ you: 0, rival: 0 });
    expect(result.wonByNone).toEqual({ you: 0, rival: 0 });
  });

  it("gives a just-typed pub its own row, named as typed", () => {
    const result = withGames(breakdown, [tapped({ venueName: "The Crown" }), tapped({ venueName: "the crown", winner: "rival" })], "8-ball");
    expect(result.venues.find((venue) => venue.name === "The Crown")).toMatchObject({ you: 1, rival: 1 });
    expect(result.venueNone).toEqual({ you: 0, rival: 0 });
  });

  it("ignores games of the other type", () => {
    expect(withGames(breakdown, [tapped({ gameType: "9-ball" })], "8-ball")).toBe(breakdown);
  });

  it("takes a game with no details back out again (Undo, or a failed save)", () => {
    const counted = withGames(breakdown, [tapped()], "8-ball");
    const result = withoutGames(counted, [{ gameId: "x", gameType: "8-ball", winner: "me", venueId: null, wonBy: null }], "8-ball");
    expect(result).toEqual(breakdown);
  });
});
