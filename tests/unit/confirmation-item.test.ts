import { describe, expect, it } from "vitest";
import { confirmationItem } from "../../lib/rivalry-changes.ts";

describe("confirmationItem (PST-1c m2)", () => {
  it("reset: many games, one game, none", () => {
    expect(confirmationItem("reset", "8-ball", { you: 30, rival: 24, games: 12 })).toBe("All 12 8-ball games (30–24)");
    expect(confirmationItem("reset", "9-ball", { you: 6, rival: 4, games: 1 })).toBe("The one 9-ball game (6–4)");
    expect(confirmationItem("reset", "9-ball", { you: 3, rival: 2, games: 0 })).toBeNull();
  });

  it("delete: many games, one game, a typed score with no games, nothing", () => {
    expect(confirmationItem("delete", "8-ball", { you: 30, rival: 24, games: 12 })).toBe("The 8-ball score, 30–24, and its 12 games");
    expect(confirmationItem("delete", "9-ball", { you: 6, rival: 4, games: 1 })).toBe("The 9-ball score, 6–4, and its one game");
    expect(confirmationItem("delete", "9-ball", { you: 3, rival: 2, games: 0 })).toBe("The 9-ball score, 3–2");
    expect(confirmationItem("delete", "8-ball", { you: 0, rival: 0, games: 0 })).toBeNull();
  });
});
