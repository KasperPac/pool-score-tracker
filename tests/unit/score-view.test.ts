import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { BreakdownSections, hasTypedPart, stateLine } from "../../components/score-view.tsx";
import type { Breakdown } from "../../lib/scores.ts";

const breakdown = (typedIn: { you: number; rival: number }, games = 2): Breakdown => ({
  overall: { you: 1, rival: 0, games },
  venues: [{ venueId: "v1", name: "The Royal", you: 1, rival: 1 }],
  wonBy: [{ code: "clean_black", label: "Clean black", you: 1, rival: 1 }],
  venueNone: { you: 0, rival: 0 },
  wonByNone: { you: 0, rival: 0 },
  typedIn,
});

describe("typed score on screen (checks 8, 9)", () => {
  it("drops 'after N games' only when a typed part is in the score", () => {
    expect(stateLine("8-ball", "Tay", 30, 24, true)).toBe("You lead by 6");
    expect(stateLine("8-ball", "Tay", 24, 30, true)).toBe("Tay leads by 6");
    expect(stateLine("8-ball", "Tay", 5, 5, true)).toBe("Level");
    expect(stateLine("8-ball", "Tay", 3, 2)).toBe("You lead by 1 after 5 games");
    expect(stateLine("8-ball", "Tay", 1, 0)).toBe("You lead by 1 after 1 game");
    expect(stateLine("8-ball", "Tay", 0, 0, true)).toBe("No games yet. Tap who won the first one.");
  });

  it("knows a typed part by a difference on either side", () => {
    expect(hasTypedPart({ you: 0, rival: 0 })).toBe(false);
    expect(hasTypedPart({ you: 0, rival: -1 })).toBe(true);
  });

  it("ends both lists with one 'Typed in' row, and writes a negative with a true minus", () => {
    const html = renderToStaticMarkup(createElement(BreakdownSections, { breakdown: breakdown({ you: 16, rival: -2 }) }));
    expect(html.match(/lbl">Typed in</g)).toHaveLength(2);
    expect(html).toContain("−2");
    expect(html).not.toContain(">-2<");
    expect(html.indexOf("The Royal")).toBeLessThan(html.indexOf("Typed in"));
  });

  it("shows no 'Typed in' row without a typed part", () => {
    expect(renderToStaticMarkup(createElement(BreakdownSections, { breakdown: breakdown({ you: 0, rival: 0 }) }))).not.toContain("Typed in");
  });
});
