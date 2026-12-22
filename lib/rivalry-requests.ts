import { SAVE_TIMEOUT_MS, notifyMissing, type FailureReason } from "./save-game";

// The browser's side of typing a score, resetting and deleting a rivalry (PST-1c), and of undoing each. One request
// each, and an honest answer: a change counts as made only when the server says so. The same save key goes on every
// attempt of one change, so a retry after a lost answer never applies it twice.

export type ChangeResult = { ok: true; eventId: string } | { ok: false; reason: FailureReason };

/** The plain words when a typed score, reset or delete could not be done. A server fault or a time-out doesn't blame the connection. */
export function notDone(what: "score" | "reset" | "delete", reason: FailureReason, stillText: string): { bold: string; rest: string } {
  const bold = what === "score" ? "Not saved." : "Not done.";
  switch (reason) {
    case "offline":
      return { bold, rest: `${stillText} Check your connection and try again.` };
    case "slow":
      return { bold, rest: `${stillText} We didn’t get an answer in time. Try again in a moment.` };
    case "signed-out":
      return { bold, rest: `${stillText} You’ve been signed out. Sign in again, then try again.` };
    case "gone":
      return { bold, rest: "This rivalry no longer exists. Go back to Your rivalries." };
    case "server":
      return { bold, rest: `${stillText} Something went wrong on our side. Try again in a moment.` };
  }
}

async function eventIdOf(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    const id = typeof body === "object" && body !== null ? (body as { eventId?: unknown }).eventId : undefined;
    return typeof id === "string" ? id : null;
  } catch {
    return null;
  }
}

async function send(url: string, method: "POST" | "DELETE", okStatus: number, body: Record<string, unknown> | null, fetchImpl: typeof fetch, timeoutMs: number): Promise<ChangeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      keepalive: true,
    });
    if (response.status === okStatus) {
      const eventId = await eventIdOf(response);
      // A 2xx with no event id can't be undone, and isn't the server's answer to this request.
      return eventId ? { ok: true, eventId } : { ok: false, reason: "server" };
    }
    if (response.status === 404) notifyMissing();
    return { ok: false, reason: response.status === 401 ? "signed-out" : response.status === 404 ? "gone" : "server" };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? "slow" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}

export function typedScoreRequest(rivalryId: string, input: { gameType: string; you: number; rival: number; saveKey: string }, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS) {
  return send(`/api/rivalries/${rivalryId}/typed-score`, "POST", 201, input, fetchImpl, timeoutMs);
}

export function resetRequest(rivalryId: string, saveKey: string, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS) {
  return send(`/api/rivalries/${rivalryId}/reset`, "POST", 200, { saveKey }, fetchImpl, timeoutMs);
}

export function deleteRivalryRequest(rivalryId: string, saveKey: string, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS) {
  return send(`/api/rivalries/${rivalryId}`, "DELETE", 200, { saveKey }, fetchImpl, timeoutMs);
}

/** The plain words when an Undo of a typed score, reset or delete could not be done; the same causes as `notDone`. */
export const UNDO_FAILED: Record<FailureReason, string> = {
  offline: "Couldn’t undo. Check your connection and try again.",
  slow: "Couldn’t undo. We didn’t get an answer in time. Try again in a moment.",
  "signed-out": "Couldn’t undo. You’ve been signed out. Sign in again, then try again.",
  gone: "Couldn’t undo. This is no longer there.",
  server: "Couldn’t undo. Something went wrong on our side. Try again in a moment.",
};

/** Undoes a typed score, reset or delete. Only a 200 counts. */
export async function undoRivalryChangeRequest(rivalryId: string, eventId: string, fetchImpl: typeof fetch = fetch, timeoutMs: number = SAVE_TIMEOUT_MS): Promise<{ ok: true } | { ok: false; reason: FailureReason }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(`/api/rivalries/${rivalryId}/events/${eventId}/undo`, { method: "POST", signal: controller.signal });
    if (response.status === 200) return { ok: true };
    return { ok: false, reason: response.status === 401 ? "signed-out" : response.status === 404 ? "gone" : "server" };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? "slow" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}
