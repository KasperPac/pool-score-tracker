import { describe, expect, it } from "vitest";
import { NOT_SAVED, editGameRequest, saveGame, type GamePayload } from "../../lib/save-game.ts";

const payload: GamePayload = { winner: "me", gameType: "8-ball", wonBy: "clean_black", venueId: "v", playedOn: "2026-12-21" };

describe("a game that can't be saved (check 14)", () => {
  it("is saved only when the server answers 201", async () => {
    const calls: { url: string; body: string }[] = [];
    const ok = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body) });
      return new Response("{}", { status: 201 });
    }) as unknown as typeof fetch;
    expect(await saveGame("r1", payload, ok)).toEqual({ ok: true });
    expect(calls).toEqual([{ url: "/api/rivalries/r1/games", body: JSON.stringify(payload) }]);
  });

  it("14.1 is not saved when the network is offline, and says the connection (O10: no offline queue)", async () => {
    let attempts = 0;
    const offline = (async () => {
      attempts += 1;
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await saveGame("r1", payload, offline)).toEqual({ ok: false, reason: "offline" });
    expect(attempts).toBe(1); // nothing retried behind the player's back
    expect(NOT_SAVED.offline).toEqual({ bold: "Not saved.", rest: "Check your connection and try again. Your choices are still here." });
  });

  it("14.2 is not saved when the server errors, and doesn't blame the connection", async () => {
    for (const status of [500, 400, 404, 200]) {
      const failing = (async () => new Response("{}", { status })) as unknown as typeof fetch;
      expect(await saveGame("r1", payload, failing), String(status)).toEqual({ ok: false, reason: "server" });
    }
    expect(NOT_SAVED.server.rest).not.toMatch(/connection|offline/i);
    expect(NOT_SAVED.server.rest).toContain("Your choices are still here.");
  });

  it("tells a signed-out player to sign in, not that we failed", async () => {
    const out = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
    expect(await saveGame("r1", payload, out)).toEqual({ ok: false, reason: "signed-out" });
    expect(NOT_SAVED["signed-out"].rest).toMatch(/sign in/i);
    expect(NOT_SAVED["signed-out"].rest).not.toMatch(/our side/i);
  });

  it("gives up when the server never answers, instead of waiting forever", async () => {
    const silent = ((_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))))) as unknown as typeof fetch;
    expect(await saveGame("r1", payload, silent, 20)).toEqual({ ok: false, reason: "slow" });
  });
});

describe("the new game's id, for Undo on the Game saved bar", () => {
  it("is passed on when the server says it, and absent when it doesn't", async () => {
    const answer = (body: string) => (async () => new Response(body, { status: 201 })) as unknown as typeof fetch;
    expect(await saveGame("r1", payload, answer('{"ok":true,"gameId":"g9"}'))).toEqual({ ok: true, gameId: "g9" });
    expect(await saveGame("r1", payload, answer("not json"))).toEqual({ ok: true });
  });
});

describe("editing a game, and the save key", () => {
  it("sends the key with a save, and PATCHes an edit, which is saved only on 200", async () => {
    const calls: { url: string; method: string; body: string }[] = [];
    const answer = (status: number) =>
      (async (url: string, init: RequestInit) => {
        calls.push({ url, method: String(init.method), body: String(init.body) });
        return new Response("{}", { status });
      }) as unknown as typeof fetch;
    const keyed = { ...payload, saveKey: "4a1f0f0e-3b1e-4c2a-9a55-0c2f5d6b7e81" };
    expect(await saveGame("r1", keyed, answer(201))).toEqual({ ok: true });
    expect(await editGameRequest("r1", "g1", payload, answer(200))).toEqual({ ok: true });
    expect(await editGameRequest("r1", "g1", payload, answer(201))).toEqual({ ok: false, reason: "server" });
    expect(calls[0]).toEqual({ url: "/api/rivalries/r1/games", method: "POST", body: JSON.stringify(keyed) });
    expect(calls[1]).toEqual({ url: "/api/rivalries/r1/games/g1", method: "PATCH", body: JSON.stringify(payload) });
  });

  it("says a game deleted meanwhile no longer exists", async () => {
    const gone = (async () => new Response("{}", { status: 404 })) as unknown as typeof fetch;
    expect(await editGameRequest("r1", "g1", payload, gone)).toEqual({ ok: false, reason: "gone" });
    expect(NOT_SAVED.gone.rest).toMatch(/no longer exists/);
  });
});

describe("a failed Undo of a typed score, reset or delete (O13)", () => {
  it("21.20 names the real cause: connection, time-out or the server", async () => {
    const { undoRivalryChangeRequest, UNDO_FAILED } = await import("../../lib/rivalry-requests.ts");
    const answer = (status: number) => (async () => new Response("{}", { status })) as unknown as typeof fetch;
    expect(await undoRivalryChangeRequest("r", "e", answer(200))).toEqual({ ok: true });
    expect(await undoRivalryChangeRequest("r", "e", answer(500))).toEqual({ ok: false, reason: "server" });
    expect(await undoRivalryChangeRequest("r", "e", answer(401))).toEqual({ ok: false, reason: "signed-out" });
    expect(await undoRivalryChangeRequest("r", "e", (async () => { throw new TypeError("x"); }) as unknown as typeof fetch)).toEqual({ ok: false, reason: "offline" });
    const never = ((_: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new Error("abort"))))) as unknown as typeof fetch;
    expect(await undoRivalryChangeRequest("r", "e", never, 10)).toEqual({ ok: false, reason: "slow" });
    expect(UNDO_FAILED.server).toContain("on our side");
    expect(UNDO_FAILED.slow).toContain("in time");
    expect(UNDO_FAILED.offline).toContain("connection");
  });
});
