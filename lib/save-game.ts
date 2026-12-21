// The browser's side of saving a game: one request, and an honest answer about whether it was saved.
// A game counts as logged only when the server says 201. Nothing is queued for later (KAS-1539, test script O10).

export interface GamePayload {
  winner: "me" | "rival";
  gameType: string;
  wonBy: string;
  venueId?: string;
  venueName?: string;
  playedOn: string;
}

export type SaveResult = { ok: true } | { ok: false; reason: "offline" | "server" };

export const SAVE_TIMEOUT_MS = 15_000;

/** The plain words shown when a save fails. The first is the approved wording; a server fault doesn't blame the connection. */
export const NOT_SAVED: Record<"offline" | "server", { bold: string; rest: string }> = {
  offline: { bold: "Not saved.", rest: "Check your connection and try again. Your choices are still here." },
  server: { bold: "Not saved.", rest: "Something went wrong on our side. Try again in a moment. Your choices are still here." },
};

export async function saveGame(
  rivalryId: string,
  payload: GamePayload,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = SAVE_TIMEOUT_MS,
): Promise<SaveResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(`/api/rivalries/${rivalryId}/games`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return response.status === 201 ? { ok: true } : { ok: false, reason: "server" };
  } catch {
    // No answer at all: the phone is offline, or the request timed out.
    return { ok: false, reason: "offline" };
  } finally {
    clearTimeout(timer);
  }
}
