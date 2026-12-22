export const VENUE_MAX = 80;

/** A typed venue name with the ends trimmed and runs of spaces made one; null when empty or too long. */
export function cleanVenueName(value: string): string | null {
  const name = value.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= VENUE_MAX ? name : null;
}

/** What two names must share to be the same venue: capitals and spacing don't count (check 4). */
export function venueKey(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** The listed venue a typed name already is, if any. */
export function matchVenue<T extends { name: string }>(venues: T[], typed: string): T | undefined {
  const key = venueKey(typed);
  return key ? venues.find((venue) => venueKey(venue.name) === key) : undefined;
}
