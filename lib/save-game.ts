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

export type FailureReason = "offline" | "server" | "slow" | "signed-out";

export type SaveResult = { ok: true } | { ok: false; reason: FailureReason };

export const SAVE_TIMEOUT_MS = 15_000;

/** The plain words shown when a save fails. The first is the approved wording; a server fault doesn't blame the connection. */
export const NOT_SAVED: Record<FailureReason, { bold: string; rest: string }> = {
  offline: { bold: "Not saved.", rest: "Check your connection and try again. Your choices are still here." },
  slow: { bold: "Not saved.", rest: "We didn’t get an answer in time. Try again in a moment. Your choices are still here." },
  "signed-out": { bold: "Not saved.", rest: "You’ve been signed out. Sign in again, then log the game. Your choices are still here." },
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
    if (response.status === 201) return { ok: true };
    return { ok: false, reason: response.status === 401 ? "signed-out" : "server" };
  } catch {
    // No answer at all: our own time-out fired (we can't say why), or the request never left the phone.
    return { ok: false, reason: controller.signal.aborted ? "slow" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}
