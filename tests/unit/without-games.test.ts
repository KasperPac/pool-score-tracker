import { describe, expect, it } from "vitest";
import { withoutGames, type Breakdown, type RemovedGame } from "../../lib/scores.ts";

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
