import { describe, expect, it } from "vitest";
import { dayLabel, dayName } from "../../lib/dates.ts";
import { isWonByFor, summarySentence, wonByChoices, wonByCodes, wonByListLabel } from "../../lib/game-options.ts";
import { cleanVenueName, matchVenue, venueKey } from "../../lib/venues.ts";

describe("the 'won by' choices follow the game type (check 7 wording, KAS-1549)", () => {
  it("7.2 lists Kasper's five for 8-ball, worded for the player who lost", () => {
    expect(wonByChoices("8-ball", "Sam").map((choice) => choice.label)).toEqual([
      "Clean black",
      "Sam potted the black early",
      "Sam fouled on the black",
      "Sam conceded",
      "Other",
    ]);
    expect(wonByChoices("8-ball", "You").map((choice) => choice.label)[3]).toBe("You conceded");
  });

  it("7.2 19.5 lists 9-ball's own five", () => {
    expect(wonByChoices("9-ball", "Sam").map((choice) => choice.label)).toEqual([
      "Sank the 9-ball",
      "9-ball on the break",
      "Sam fouled three times in a row",
      "Sam conceded",
      "Other",
    ]);
  });

  it("7.3 accepts only the codes of its own type", () => {
    expect(wonByCodes("8-ball")).toEqual(["clean_black", "black_potted_early", "foul_on_black", "conceded", "other"]);
    expect(isWonByFor("8-ball", "clean_black")).toBe(true);
    expect(isWonByFor("9-ball", "clean_black")).toBe(false);
    expect(isWonByFor("8-ball", "sank_nine")).toBe(false);
    expect(isWonByFor("9-ball", "conceded")).toBe(true);
    expect(isWonByFor("9-ball", undefined)).toBe(false);
  });

  it("uses the short wording in lists", () => {
    expect(wonByListLabel("8-ball", "black_potted_early")).toBe("Black potted early");
    expect(wonByListLabel("9-ball", "three_fouls")).toBe("Three fouls in a row");
  });
});

describe("the sentence in the foot of the sheet (I4)", () => {
  const base = { winner: "You", opponent: "Sam", type: "8-ball" as const };
  it("19.4 says what is missing until the game is complete", () => {
    expect(summarySentence({ ...base, venue: "The Royal", wonBy: null })).toEqual({ text: "Pick how it was won.", complete: false });
    expect(summarySentence({ ...base, venue: null, wonBy: null })).toEqual({ text: "Pick where, and how it was won.", complete: false });
    expect(summarySentence({ ...base, venue: "   ", wonBy: "clean_black" })).toEqual({ text: "Pick where, and how it was won.", complete: false });
  });
  it("then reads the game back", () => {
    expect(summarySentence({ ...base, venue: "The Royal", wonBy: "foul_on_black" })).toEqual({ text: "You won at The Royal. Sam fouled on the black.", complete: true });
    expect(summarySentence({ winner: "Sam", opponent: "You", type: "9-ball", venue: "Kings Cue", wonBy: "three_fouls" }).text).toBe("Sam won at Kings Cue. You fouled three times in a row.");
  });
});

describe("venue names (check 4)", () => {
  it("are tidied, and empty or too long ones are refused", () => {
    expect(cleanVenueName("  The   Royal ")).toBe("The Royal");
    expect(cleanVenueName("   ")).toBeNull();
    expect(cleanVenueName("")).toBeNull();
    expect(cleanVenueName("x".repeat(80))).not.toBeNull();
    expect(cleanVenueName("x".repeat(81))).toBeNull();
    expect(cleanVenueName("O'Malley's Bar & Café")).toBe("O'Malley's Bar & Café");
  });
  it("match a listed venue whatever the capitals and spacing", () => {
    const venues = [{ name: "The Royal" }, { name: "Kings Cue" }];
    for (const typed of ["the royal", "THE ROYAL", " The Royal ", "The   Royal"]) expect(matchVenue(venues, typed)).toBe(venues[0]);
    expect(matchVenue(venues, "Royal")).toBeUndefined();
    expect(matchVenue(venues, "   ")).toBeUndefined();
    expect(venueKey(" The  ROYAL ")).toBe("the royal");
  });
});

describe("days", () => {
  it("name a day, and say Today for today", () => {
    expect(dayName("2026-12-19")).toBe("Sat 19 Dec");
    expect(dayLabel("2026-12-21", "2026-12-21")).toBe("Today");
    expect(dayLabel("2026-12-19", "2026-12-21")).toBe("Sat 19 Dec");
  });
});
