// The browser's side of saving a game: one request, and an honest answer about whether it was saved.
// A game counts as logged only when the server says 201. Nothing is queued for later (KAS-1539, test script O10).

export interface GamePayload {
  winner: "me" | "rival";
  gameType: string;
  wonBy: string;
  venueId?: string;
  venueName?: string;
  playedOn: string;
  /** Made when the sheet opens; the same key on every attempt of one save. */
  saveKey?: string;
}

export type FailureReason = "offline" | "server" | "slow" | "signed-out" | "gone";

export type SaveResult = { ok: true; gameId?: string } | { ok: false; reason: FailureReason };

export const SAVE_TIMEOUT_MS = 15_000;

/** The plain words shown when a save fails. The first is the approved wording; a server fault doesn't blame the connection. */
export const NOT_SAVED: Record<FailureReason, { bold: string; rest: string }> = {
  offline: { bold: "Not saved.", rest: "Check your connection and try again. Your choices are still here." },
  slow: { bold: "Not saved.", rest: "We didn’t get an answer in time. Try again in a moment. Your choices are still here." },
  "signed-out": { bold: "Not saved.", rest: "You’ve been signed out. Sign in again, then log the game. Your choices are still here." },
  gone: { bold: "Not saved.", rest: "This game no longer exists. Close this sheet to see the list as it is now." },
  server: { bold: "Not saved.", rest: "Something went wrong on our side. Try again in a moment. Your choices are still here." },
};

/** The plain words shown when a delete fails. */
export const NOT_DELETED: Record<FailureReason, { bold: string; rest: string }> = {
  offline: { bold: "Not deleted.", rest: "Check your connection and try again." },
  slow: { bold: "Not deleted.", rest: "We didn’t get an answer in time. Try again in a moment." },
  "signed-out": { bold: "Not deleted.", rest: "You’ve been signed out. Sign in again, then delete the game." },
  gone: { bold: "Not deleted.", rest: "This game no longer exists. Close this sheet to see the list as it is now." },
  server: { bold: "Not deleted.", rest: "Something went wrong on our side. Try again in a moment." },
};

export async function saveGame(rivalryId: string, payload: GamePayload, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS): Promise<SaveResult> {
  return send(`/api/rivalries/${rivalryId}/games`, "POST", 201, payload, fetchImpl, timeoutMs);
}

/** Saves changes to a game. A game deleted meanwhile (404) says so, instead of "something went wrong". */
export async function editGameRequest(rivalryId: string, gameId: string, payload: GamePayload, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS): Promise<SaveResult> {
  return send(`/api/rivalries/${rivalryId}/games/${gameId}`, "PATCH", 200, payload, fetchImpl, timeoutMs);
}

/** The id of the game the server answered with, when it says one (a new game's, for Undo). */
async function answeredGameId(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    const id = typeof body === "object" && body !== null ? (body as { gameId?: unknown }).gameId : undefined;
    return typeof id === "string" ? id : undefined;
  } catch {
    return undefined;
  }
}

async function send(url: string, method: "POST" | "PATCH", okStatus: number, payload: GamePayload, fetchImpl: typeof fetch, timeoutMs: number): Promise<SaveResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (response.status === okStatus) return { ok: true, gameId: await answeredGameId(response) };
    return { ok: false, reason: response.status === 401 ? "signed-out" : response.status === 404 && method === "PATCH" ? "gone" : "server" };
  } catch {
    // No answer at all: our own time-out fired (we can't say why), or the request never left the phone.
    return { ok: false, reason: controller.signal.aborted ? "slow" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}

/** Deletes a game. Only a 200 counts as deleted. */
export async function deleteGameRequest(rivalryId: string, gameId: string, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS): Promise<SaveResult> {
  return sendBare(`/api/rivalries/${rivalryId}/games/${gameId}`, "DELETE", fetchImpl, timeoutMs);
}

/** Brings back the game just deleted. */
export async function undoDeleteRequest(rivalryId: string, gameId: string, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS): Promise<SaveResult> {
  return sendBare(`/api/rivalries/${rivalryId}/games/${gameId}/undo`, "POST", fetchImpl, timeoutMs);
}

async function sendBare(url: string, method: "POST" | "DELETE", fetchImpl: typeof fetch, timeoutMs: number): Promise<SaveResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { method, signal: controller.signal });
    if (response.status === 200) return { ok: true };
    return { ok: false, reason: response.status === 401 ? "signed-out" : response.status === 404 ? "gone" : "server" };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? "slow" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}
