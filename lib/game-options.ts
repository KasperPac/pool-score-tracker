// What a game is made of, and the words for it. No database and no browser code in here, so the server,
// the sheet and the tests all read the same lists. The codes are the ones the games table allows.

export const GAME_TYPES = ["8-ball", "9-ball"] as const;
export type GameType = (typeof GAME_TYPES)[number];

export type WonBy = "clean_black" | "black_potted_early" | "foul_on_black" | "conceded" | "other" | "sank_nine" | "nine_on_break" | "three_fouls";

interface WonByOption {
  code: WonBy;
  /** The choice in the sheet; `{opponent}` is the player who lost. */
  choice: string;
  /** The same way of winning in a list of games. */
  list: string;
  /** The end of the sentence in the sheet's foot, after "You won at The Royal." */
  sentence: string;
}

// KAS-1549: Kasper's five for 8-ball, and 9-ball's own five.
const WON_BY: Record<GameType, WonByOption[]> = {
  "8-ball": [
    { code: "clean_black", choice: "Clean black", list: "Clean black", sentence: "Clean black." },
    { code: "black_potted_early", choice: "{opponent} potted the black early", list: "Black potted early", sentence: "{opponent} potted the black early." },
    { code: "foul_on_black", choice: "{opponent} fouled on the black", list: "Foul on the black", sentence: "{opponent} fouled on the black." },
    { code: "conceded", choice: "{opponent} conceded", list: "Conceded", sentence: "{opponent} conceded." },
    { code: "other", choice: "Other", list: "Other", sentence: "Other." },
  ],
  "9-ball": [
    { code: "sank_nine", choice: "Sank the 9-ball", list: "Sank the 9-ball", sentence: "Sank the 9-ball." },
    { code: "nine_on_break", choice: "9-ball on the break", list: "9-ball on the break", sentence: "9-ball on the break." },
    { code: "three_fouls", choice: "{opponent} fouled three times in a row", list: "Three fouls in a row", sentence: "{opponent} fouled three times in a row." },
    { code: "conceded", choice: "{opponent} conceded", list: "Conceded", sentence: "{opponent} conceded." },
    { code: "other", choice: "Other", list: "Other", sentence: "Other." },
  ],
};

export function isGameType(value: unknown): value is GameType {
  return value === "8-ball" || value === "9-ball";
}

/** The five ways to win a game of this type, in the order they are shown. */
export function wonByCodes(type: GameType): WonBy[] {
  return WON_BY[type].map((option) => option.code);
}

export function isWonByFor(type: GameType, code: unknown): code is WonBy {
  return WON_BY[type].some((option) => option.code === code);
}

function findOption(type: GameType, code: WonBy): WonByOption | undefined {
  return WON_BY[type].find((option) => option.code === code);
}

/** The choices in the sheet, worded for whoever lost (`opponent` is "You" or the rival's name). */
export function wonByChoices(type: GameType, opponent: string): { code: WonBy; label: string }[] {
  return WON_BY[type].map((option) => ({ code: option.code, label: option.choice.replace("{opponent}", opponent) }));
}

/** The short wording used in a list of games. */
export function wonByListLabel(type: GameType, code: string): string {
  return findOption(type, code as WonBy)?.list ?? code;
}

/**
 * The sentence in the foot of the sheet. Until the game is complete it says what is missing instead
 * (rule B8: the button stays live and says what's missing).
 */
export function summarySentence(input: { winner: string; opponent: string; type: GameType; venue: string | null; wonBy: WonBy | null }): { text: string; complete: boolean } {
  const venue = input.venue?.trim() ? input.venue.trim() : null;
  if (!venue) return { text: "Pick where, and how it was won.", complete: false };
  if (!input.wonBy) return { text: "Pick how it was won.", complete: false };
  const option = findOption(input.type, input.wonBy);
  if (!option) return { text: "Pick how it was won.", complete: false };
  return { text: `${input.winner} won at ${venue}. ${option.sentence.replace("{opponent}", input.opponent)}`, complete: true };
}
