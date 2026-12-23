export const RULES_MAX = 500;
export const NOTE_MAX = 280;

// A lone half of an emoji can't be stored; a valid pair (a whole emoji) is fine.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** How many characters a player sees: an emoji counts as one, not two. */
export function characterCount(value: string): number {
  return [...value].length;
}

/**
 * A free-text value as it is stored: line breaks as "\n", nothing else changed (apostrophes, emoji and inner spacing stay as typed).
 * Nothing but spaces is "empty" (null). Returns "invalid" for anything not text, over `max` characters, or that can't be stored.
 */
export function cleanFreeText(value: unknown, max: number): string | null | "invalid" {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return "invalid";
  if (LONE_SURROGATE.test(value) || value.includes("\u0000")) return "invalid";
  const text = value.replace(/\r\n?/g, "\n");
  if (text.trim() === "") return null;
  return characterCount(text) > max ? "invalid" : text;
}
