import { chromium, expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { post, signUp, uniqueEmail, withDatabase } from "./helpers";

// PST-1c (KAS-1774): type the score, reset and delete a rivalry. Test names start with the step number of
// docs/test-scripts/PST-1.md section PST-1c. The first group talks to the built app over HTTP (what the screens'
// requests do, and the pages they come back to); the second needs Chromium and is skipped where none is installed.

const today = new Date().toISOString().slice(0, 10);
const game = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: today, ...over });
const key = () => crypto.randomUUID();

type Playwright = { request: { newContext: (o: { baseURL?: string }) => Promise<APIRequestContext> } };

interface Pair {
  id: string;
  a: APIRequestContext;
  e: APIRequestContext;
  token: string;
}

async function newPlayer(playwright: Playwright, baseURL: string | undefined, name: string): Promise<APIRequestContext> {
  const context = await playwright.request.newContext({ baseURL });
  await signUp(context, name, uniqueEmail(name.split(" ")[0]));
  return context;
}

/** A starts a rivalry (typing "Eden"); with `join`, E (Eden QA) joins by the invite link before any game. */
async function pair(request: APIRequestContext, playwright: Playwright, baseURL: string | undefined, join = true): Promise<Pair> {
  await signUp(request, "Alex QA", uniqueEmail("alex"));
  const start = await post(request, "/api/rivalries", { rival: "Eden" });
  const location = new URL(start.headers().location);
  const id = location.pathname.split("/")[2];
  const page = await (await request.get(`${location.pathname}${location.search}`)).text();
  const path = new URL(page.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "").pathname;
  const e = await newPlayer(playwright, baseURL, "Eden QA");
  if (join) await post(e, `/api${path}`, {});
  return { id, a: request, e, token: path.split("/").pop() ?? "" };
}

const text = async (player: APIRequestContext, path: string) => (await player.get(path)).text();
/** The two big numbers (you, rival) of a rivalry page. */
const score = (html: string) => [...html.matchAll(/class="num">(\d+)</g)].map((match) => Number(match[1])).slice(0, 2);
/** Every number and row a rivalry page shows about the score, so two pages can be compared. */
const view = (html: string) => [...html.matchAll(/class="num">\d+<|data-row="[^"]*"[^>]*>(?:<span[^>]*>[^<]*<\/span>){3}|<b>[^<]* won<\/b><small>[^<]*<\/small>/g)].map((match) => match[0]).join("\n");
const typedRows = (html: string) => [...html.matchAll(/<li data-row="Typed in">(.*?)<\/li>/g)].map((match) => [...match[1].matchAll(/>(−?\d+)</g)].map((n) => n[1]));
const typed = (request: APIRequestContext, id: string, over: Record<string, unknown> = {}) =>
  request.post(`/api/rivalries/${id}/typed-score`, { data: { gameType: "8-ball", you: 12, rival: 9, saveKey: key(), ...over } });
const eventOf = async (response: { json: () => Promise<unknown> }) => ((await response.json()) as { eventId: string }).eventId;
const undo = (request: APIRequestContext, id: string, eventId: string) => request.post(`/api/rivalries/${id}/events/${eventId}/undo`);

/** R5's games K1 to K4 (as the script's table): A and E log them. */
async function r5Games(p: Pair) {
  const k1 = await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
  await p.e.post(`/api/rivalries/${p.id}/games`, { data: game({ wonBy: "conceded" }) });
  await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ wonBy: null, venueName: undefined }) });
  await p.e.post(`/api/rivalries/${p.id}/games`, { data: game({ gameType: "9-ball", wonBy: "sank_nine", venueName: "Kings Cue" }) });
  return ((await k1.json()) as { gameId: string }).gameId;
}

test.describe("PST-1c over HTTP", () => {
  test("21.1 typed score › either player can type it over HTTP, and the page shows it", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    expect((await typed(p.a, p.id)).status()).toBe(201);
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([12, 9]);
    expect((await typed(p.e, p.id, { gameType: "9-ball", you: 6, rival: 4 })).status()).toBe(201);
    expect(score(await text(p.e, `/rivalries/${p.id}?type=9-ball`))).toEqual([6, 4]);
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("You lead by 3<");
    await p.e.dispose();
  });

  test("21.2 typed score › only whole numbers 0 to 999", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    for (const bad of ["", "a", "12a", -1, 1.5, "1,5", "1e2", 1000, " "]) {
      expect((await typed(p.a, p.id, { you: bad })).status(), String(bad)).toBe(400);
      expect((await typed(p.a, p.id, { rival: bad })).status(), String(bad)).toBe(400);
    }
    expect(await text(p.a, `/rivalries/${p.id}`)).not.toContain("Score set to");
    for (const [you, rival] of [[0, 0], [999, 999], ["007", 7]] as const) expect((await typed(p.a, p.id, { you, rival })).status()).toBe(201);
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([7, 7]);
    await p.e.dispose();
  });

  test("21.3 typed score › 8-ball and 9-ball are typed apart", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await p.e.post(`/api/rivalries/${p.id}/games`, { data: game({ gameType: "9-ball", wonBy: "sank_nine" }) });
    await typed(p.a, p.id);
    expect(score(await text(p.a, `/rivalries/${p.id}?type=9-ball`))).toEqual([0, 1]);
    expect(await text(p.a, `/rivalries/${p.id}?type=9-ball`)).not.toContain("Typed in");
    expect(await text(p.a, "/rivalries")).toContain("12–9 in 8-ball");
    expect(await text(p.e, "/rivalries")).toContain("9–12 in 8-ball");
    await p.e.dispose();
  });

  test("21.4 typed score › later games, deletes and Undo move it from there", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const k1 = await r5Games(p);
    await typed(p.a, p.id);
    const s1 = view(await text(p.a, `/rivalries/${p.id}?type=8-ball`));
    expect((await p.a.delete(`/api/rivalries/${p.id}/games/${k1}`)).status()).toBe(200);
    expect(score(await text(p.a, `/rivalries/${p.id}?type=8-ball`))).toEqual([11, 9]);
    expect((await p.a.post(`/api/rivalries/${p.id}/games/${k1}/undo`)).status()).toBe(200);
    expect(view(await text(p.a, `/rivalries/${p.id}?type=8-ball`))).toBe(s1);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ wonBy: null, venueName: undefined }) });
    expect(score(await text(p.a, `/rivalries/${p.id}?type=8-ball`))).toEqual([13, 9]);
    expect(score(await text(p.e, `/rivalries/${p.id}?type=8-ball`))).toEqual([9, 13]);
    await p.e.dispose();
  });

  test("21.5 typed score › \"Typed in\" makes every view add up, including a minus", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id);
    let html = await text(p.a, `/rivalries/${p.id}?type=8-ball`);
    expect(typedRows(html)).toEqual([["10", "8"], ["10", "8"]]);
    expect(html.indexOf('data-row="Not recorded"')).toBeLessThan(html.indexOf('data-row="Typed in"'));
    expect(typedRows(await text(p.e, `/rivalries/${p.id}?type=8-ball`))).toEqual([["8", "10"], ["8", "10"]]);
    await typed(p.a, p.id, { you: 1, rival: 0 });
    html = await text(p.a, `/rivalries/${p.id}?type=8-ball`);
    expect(typedRows(html)).toEqual([["−1", "−1"], ["−1", "−1"]]); // A counted 2 games and typed 1, E counted 1 and typed 0
    expect(score(html)).toEqual([1, 0]);
    expect(html).not.toContain("NaN");
    await p.e.dispose();
  });

  test("21.23 screens › the full-score page does not call a typed score \"games\"", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await post(p.a, `/api/rivalries/${p.id}/games`, game());
    await typed(p.a, p.id, { you: 12, rival: 9 });
    const html = await text(p.a, `/rivalries/${p.id}/score?type=8-ball`);
    expect(html).toContain("You lead by 3");
    expect(html).not.toMatch(/after \d+ games?/);
    await p.e.dispose();
  });

  test("21.14 delete › a deleted rivalry's activity gives its players only who and when", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await typed(p.a, p.id, { you: 3, rival: 2 });
    await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    for (const player of [p.a, p.e]) {
      const activity = (await (await player.get(`/api/rivalries/${p.id}/activity`)).json()) as { deleted: { by: string }; latest: unknown; changes: Record<string, unknown> };
      expect(activity.deleted.by).toBeTruthy();
      expect(activity.latest).toBeNull();
      expect(activity.changes).toEqual({ "8-ball": null, "9-ball": null });
    }
    await p.e.dispose();
  });

  test("21.6 typed score › Undo puts score and breakdowns back", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id, { you: 1, rival: 0 });
    const s5 = view(await text(p.a, `/rivalries/${p.id}?type=8-ball`));
    const second = await typed(p.a, p.id, { you: 20, rival: 20 });
    expect(score(await text(p.a, `/rivalries/${p.id}?type=8-ball`))).toEqual([20, 20]);
    expect((await undo(p.a, p.id, await eventOf(second))).status()).toBe(200);
    expect(view(await text(p.a, `/rivalries/${p.id}?type=8-ball`))).toBe(s5);
    expect(view(await text(p.e, `/rivalries/${p.id}?type=8-ball`)).length).toBeGreaterThan(0);
    await p.e.dispose();
  });

  test("21.7 typed score › the rival sees it with who and when (server)", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await typed(p.a, p.id);
    expect(await text(p.e, `/rivalries/${p.id}`)).toContain("Score set to 9–12 by Alex QA today");
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("Score set to 12–9 by you today");
    const activity = (await (await p.e.get(`/api/rivalries/${p.id}/activity`)).json()) as { latest: { by: string } };
    expect(activity.latest.by).toBe("Alex QA");
    await typed(p.e, p.id, { gameType: "9-ball", you: 6, rival: 4 });
    expect(await text(p.a, `/rivalries/${p.id}?type=9-ball`)).toContain("Score set to 4–6 by Eden QA today");
    await p.e.dispose();
  });

  test("21.9 reset › scores, games and breakdowns empty, players and pubs kept", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id);
    expect((await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } })).status()).toBe(200);
    for (const player of [p.a, p.e]) {
      for (const type of ["", "?type=9-ball"]) {
        const html = await text(player, `/rivalries/${p.id}${type}`);
        expect(score(html)).toEqual([0, 0]);
        expect(html).not.toContain("Typed in");
        expect(html).not.toContain("By venue");
        expect(html).not.toContain("Latest games");
      }
    }
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("No games yet. Tap who won the first one.");
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("Reset to 0–0 by Eden QA today");
    const venues = await withDatabase((client) => client.query("select name from venues where rivalry_id = $1 order by name", [p.id]));
    expect(venues.rows.map((row) => row.name)).toEqual(["Kings Cue", "The Royal"]);
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("You v Eden QA");
    await p.e.dispose();
  });

  test("21.10 reset › Undo restores everything; after it, the reset stays", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id);
    const before = [view(await text(p.a, `/rivalries/${p.id}?type=8-ball`)), view(await text(p.a, `/rivalries/${p.id}?type=9-ball`))];
    const reset = await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    expect((await undo(p.e, p.id, await eventOf(reset))).status()).toBe(200);
    expect([view(await text(p.a, `/rivalries/${p.id}?type=8-ball`)), view(await text(p.a, `/rivalries/${p.id}?type=9-ball`))]).toEqual(before);
    const again = await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    expect(again.status()).toBe(200);
    expect(score(await text(p.e, `/rivalries/${p.id}?type=8-ball`))).toEqual([0, 0]);
    await p.e.dispose();
  });

  test("21.11 reset › the rival sees 0–0 with who and when", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    const html = await text(p.a, `/rivalries/${p.id}`);
    expect(html).toContain("Reset to 0–0 by Eden QA today");
    expect(score(html)).toEqual([0, 0]);
    for (const player of [p.a, p.e]) expect(await text(player, "/rivalries")).toContain("0–0 in 8-ball");
    await p.e.dispose();
  });

  test("21.12 reset › one tap after a reset shows 1–0", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id);
    await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ wonBy: null, venueName: undefined }) });
    const html = await text(p.a, `/rivalries/${p.id}`);
    expect(score(html)).toEqual([1, 0]);
    expect(html).not.toContain("Typed in");
    expect(score(await text(p.e, `/rivalries/${p.id}`))).toEqual([0, 1]);
    await p.e.dispose();
  });

  test("21.14 delete › lands on the list; Undo brings it all back", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    await r5Games(p);
    await typed(p.a, p.id, { gameType: "9-ball", you: 3, rival: 2 });
    const before = [view(await text(p.a, `/rivalries/${p.id}?type=8-ball`)), view(await text(p.a, `/rivalries/${p.id}?type=9-ball`))];
    const del = await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    expect(del.status()).toBe(200);
    for (const player of [p.a, p.e]) expect(await text(player, "/rivalries")).not.toContain(`/rivalries/${p.id}"`);
    // Undo only by who did it.
    const eventId = await eventOf(del);
    expect((await undo(p.e, p.id, eventId)).status()).toBe(404);
    expect((await undo(p.a, p.id, eventId)).status()).toBe(200);
    for (const player of [p.a, p.e]) expect(await text(player, "/rivalries")).toContain(`/rivalries/${p.id}"`);
    expect([view(await text(p.a, `/rivalries/${p.id}?type=8-ball`)), view(await text(p.a, `/rivalries/${p.id}?type=9-ball`))]).toEqual(before);
    await p.e.dispose();
  });

  test("21.15 delete › the rival is told and can't log into it (server)", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const del = await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    const activity = (await (await p.e.get(`/api/rivalries/${p.id}/activity`)).json()) as { deleted: { by: string } };
    expect(activity.deleted.by).toBe("Alex QA");
    for (const data of [game(), game({ winner: "rival" })]) expect((await p.e.post(`/api/rivalries/${p.id}/games`, { data })).status()).toBe(404);
    expect((await typed(p.e, p.id)).status()).toBe(404);
    await undo(p.a, p.id, await eventOf(del));
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([0, 0]);
    expect(await text(p.a, `/rivalries/${p.id}`)).not.toContain("Latest games");
    await p.e.dispose();
  });

  test("21.16 delete › old address is not found for everyone; unused invite doesn't work", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const lone = await playwright.request.newContext({ baseURL });
    await signUp(lone, "Dana QA", uniqueEmail("dana"));
    // R6: never joined. Its invite is unused.
    const start = await post(lone, "/api/rivalries", { rival: "Sam" });
    const r6 = new URL(start.headers().location).pathname.split("/")[2];
    const invitePage = await text(lone, `/rivalries/${r6}/invite`);
    const token = new URL(invitePage.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "").pathname.split("/").pop() ?? "";
    await r5Games(p);
    await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    await lone.delete(`/api/rivalries/${r6}`, { data: { saveKey: key() } });
    const stranger = await newPlayer(playwright, baseURL, "Casey QA");
    const signedOut = await playwright.request.newContext({ baseURL });
    const madeUp = "00000000-0000-4000-8000-000000000000";
    for (const [who, player] of [["A", p.a], ["E", p.e], ["C", stranger], ["signed out", signedOut]] as const) {
      for (const suffix of ["", "/score"]) {
        const gone = await player.get(`/rivalries/${p.id}${suffix}`);
        const never = await player.get(`/rivalries/${madeUp}${suffix}`);
        expect(gone.status(), who).toBe(never.status());
        const body = await gone.text();
        expect(body, who).not.toContain("Eden");
        expect(body, who).not.toContain("Alex QA");
        expect(body.match(/<title>[^<]*<\/title>/)?.[0]).toBe((await never.text()).match(/<title>[^<]*<\/title>/)?.[0]);
      }
    }
    const dana = await newPlayer(playwright, baseURL, "Dee QA");
    const invite = await dana.get(`/join/${token}`);
    expect(await invite.text()).toContain("We can’t find that invite");
    expect((await post(dana, `/api/join/${token}`, {})).status()).not.toBe(201);
    expect(await text(dana, "/rivalries")).not.toContain(`/rivalries/${r6}`);
    for (const player of [lone, stranger, signedOut, dana, p.e]) await player.dispose();
  });

  test("21.17 before join › the starter can type, reset and delete", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL, false);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ winner: "me" }) });
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ winner: "rival" }) });
    expect((await typed(p.a, p.id, { you: 5, rival: 3 })).status()).toBe(201);
    expect(typedRows(await text(p.a, `/rivalries/${p.id}`))[0]).toEqual(["4", "2"]);
    const reset = await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    expect((await undo(p.a, p.id, await eventOf(reset))).status()).toBe(200);
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([5, 3]);
    await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([1, 0]);
    const del = await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    expect(del.status()).toBe(200);
    expect((await undo(p.a, p.id, await eventOf(del))).status()).toBe(200);
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("hasn’t joined yet");
    await p.e.dispose();
  });

  test("21.18 access › only the two players can type, reset or delete; Undo only by who did it", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const stranger = await newPlayer(playwright, baseURL, "Casey QA");
    const signedOut = await playwright.request.newContext({ baseURL });
    const madeUp = "00000000-0000-4000-8000-000000000000";
    const body = { saveKey: key() };
    const attempts = (player: APIRequestContext, id: string) => [
      player.post(`/api/rivalries/${id}/typed-score`, { data: { gameType: "8-ball", you: 1, rival: 1, saveKey: key() } }),
      player.post(`/api/rivalries/${id}/reset`, { data: body }),
      player.delete(`/api/rivalries/${id}`, { data: body }),
      player.post(`/api/rivalries/${id}/events/${madeUp}/undo`),
      player.get(`/api/rivalries/${id}/activity`),
    ];
    for (const player of [stranger, signedOut]) {
      const real = await Promise.all(attempts(player, p.id));
      const fake = await Promise.all(attempts(player, madeUp));
      expect(await Promise.all(real.map((r) => r.status()))).toEqual(await Promise.all(fake.map((r) => r.status())));
      expect(await Promise.all(real.map((r) => r.text()))).toEqual(await Promise.all(fake.map((r) => r.text())));
    }
    expect(await text(p.a, `/rivalries/${p.id}`)).not.toContain("Score set");
    const reset = await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    expect((await undo(p.a, p.id, await eventOf(reset))).status()).toBe(404);
    expect((await undo(stranger, p.id, await eventOf(reset))).status()).toBe(404);
    expect(await text(p.a, `/rivalries/${p.id}`)).toContain("Reset to 0–0 by Eden QA");
    for (const player of [stranger, signedOut, p.e]) await player.dispose();
  });

  test("21.19 separation › one rivalry's type, reset and delete leave the others", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const other = await post(request, "/api/rivalries", { rival: "Jordan" });
    const otherId = new URL(other.headers().location).pathname.split("/")[2];
    await request.post(`/api/rivalries/${otherId}/games`, { data: game({ venueName: "Coopers Arms" }) });
    const before = view(await text(p.a, `/rivalries/${otherId}`));
    await typed(p.a, p.id);
    await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    expect(view(await text(p.a, `/rivalries/${otherId}`))).toBe(before);
    expect(await text(p.a, "/rivalries")).toContain("1–0 in 8-ball");
    await p.e.dispose();
  });

  test("21.22 failures › a repeated attempt never applies a change twice", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const saveKey = key();
    const first = await typed(p.a, p.id, { saveKey });
    const second = await typed(p.a, p.id, { saveKey });
    expect(await eventOf(second)).toBe(await eventOf(first));
    const resetKey = key();
    const r1 = await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: resetKey } });
    const r2 = await p.a.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: resetKey } });
    expect(await eventOf(r2)).toBe(await eventOf(r1));
    const deleteKey = key();
    const d1 = await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: deleteKey } });
    const d2 = await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: deleteKey } });
    expect(await eventOf(d2)).toBe(await eventOf(d1));
    const events = await withDatabase((client) => client.query("select kind from rivalry_events where rivalry_id = $1 order by seq", [p.id]));
    expect(events.rows.map((row) => row.kind)).toEqual(["set_score", "reset", "delete"]);
    await p.e.dispose();
  });
});

test.describe("PST-1c in a browser", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeAll(async () => {
    try {
      await (await chromium.launch()).close();
    } catch {
      test.skip(true, "no Chromium installed here");
    }
  });

  test("21.1 typed score › either player types the score and it shows straight away", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await page.getByRole("button", { name: "Edit score" }).click();
    await expect(page.getByRole("dialog", { name: "Edit the 8-ball score" })).toBeVisible();
    // The save is held unanswered for 2 seconds: the score must already be on screen; the Undo bar comes only with the answer.
    await page.route(`**/api/rivalries/${p.id}/typed-score`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await page.getByLabel("You", { exact: true }).fill("12");
    await page.getByLabel("Eden QA").fill("9");
    await page.getByRole("button", { name: "Save score" }).click();
    await expect(page.locator(".hero .num").first()).toHaveText("12", { timeout: 300 });
    await expect(page.locator(".hero .num").nth(1)).toHaveText("9");
    await expect(page.locator(".toast")).toBeHidden();
    await expect(page.locator(".toast")).toContainText("Score set to 12–9", { timeout: 8000 });
    await page.reload();
    await expect(page.locator(".hero .num").first()).toHaveText("12");
    await p.e.dispose();
  });

  test("21.7 typed score › the rival sees it with who and when", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await typed(p.e, p.id, { you: 9, rival: 12 });
    await expect(page.locator(".changed")).toContainText("Score set to 12–9 by Eden QA today", { timeout: 5000 });
    await p.e.dispose();
  });

  test("21.7 typed score › the rival's open page shows a typed score and a reset from the check's answer, not the full reload", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await expect(page.locator(".hero .num").first()).toHaveText("0");
    // The page's own data reload is held for 6 seconds: the numbers must come from the change check's answer.
    await page.route((url) => url.searchParams.has("_rsc"), async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      await route.continue();
    });
    await typed(p.e, p.id, { you: 9, rival: 12 });
    await expect(page.locator(".hero .num").first()).toHaveText("12", { timeout: 3000 });
    await expect(page.locator(".hero .num").nth(1)).toHaveText("9");
    await expect(page.locator(".changed")).toHaveText("Score set to 12–9 by Eden QA today", { timeout: 3000 });
    await p.e.post(`/api/rivalries/${p.id}/reset`, { data: { saveKey: key() } });
    await expect(page.locator(".hero .num").first()).toHaveText("0", { timeout: 3000 });
    await expect(page.locator(".hero .num").nth(1)).toHaveText("0");
    await expect(page.locator(".changed")).toHaveText("Reset to 0–0 by Eden QA today", { timeout: 3000 });
    await p.e.dispose();
  });

  test("21.8 reset › confirmation names the rival, Cancel changes nothing", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
    await page.goto(`/rivalries/${p.id}`);
    const opener = page.getByRole("button", { name: /Reset to 0–0/ });
    await opener.click();
    const dialog = page.getByRole("alertdialog", { name: "Reset to 0–0?" });
    await expect(dialog).toContainText("Eden QA");
    await expect(dialog).toContainText("The one 8-ball game (1–0)");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator(".hero .num").first()).toHaveText("1");
    await p.e.dispose();
  });

  test("21.13 delete › confirmation names the rival and the score, Cancel changes nothing", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
    await page.goto(`/rivalries/${p.id}`);
    await page.getByRole("button", { name: /Delete rivalry/ }).click();
    const dialog = page.getByRole("alertdialog", { name: "Delete this rivalry?" });
    await expect(dialog).toContainText("You v Eden QA");
    await expect(dialog).toContainText("The 8-ball score, 1–0, and its one game");
    await expect(dialog).toContainText("After that it can’t be brought back.");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    expect(await text(p.e, "/rivalries")).toContain(`/rivalries/${p.id}`);
    await p.e.dispose();
  });

  test("21.13 delete › a typed score with no games names no game count", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await typed(p.a, p.id, { gameType: "9-ball", you: 3, rival: 2 });
    await page.goto(`/rivalries/${p.id}?type=9-ball`);
    await page.getByRole("button", { name: /Delete rivalry/ }).click();
    const dialog = page.getByRole("alertdialog", { name: "Delete this rivalry?" });
    await expect(dialog).toContainText("The 9-ball score, 3–2");
    await expect(dialog).not.toContainText("0 games");
    await expect(dialog).not.toContainText("its one game");
    await p.e.dispose();
  });

  test("21.15 delete › the rival is told and can't log into it", async ({ page, browser, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    // E has the page open; A (the Playwright request context) deletes.
    const eContext = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 }, storageState: await p.e.storageState() });
    const ePage = await eContext.newPage();
    await ePage.goto(`/rivalries/${p.id}`);
    await expect(ePage.getByRole("button", { name: /Delete rivalry/ })).toBeVisible();
    await p.a.delete(`/api/rivalries/${p.id}`, { data: { saveKey: key() } });
    await expect(ePage.getByRole("heading", { name: "Alex QA deleted this rivalry" })).toBeVisible({ timeout: 5000 });
    await expect(ePage.getByText("Its score and games are gone for both of you.")).toBeVisible();
    await expect(ePage.getByRole("link", { name: "Your rivalries" })).toBeVisible();
    const gone = await p.e.get(`/rivalries/${p.id}`);
    const never = await p.e.get(`/rivalries/00000000-0000-4000-8000-000000000000`);
    expect(gone.status()).toBe(never.status());
    expect(await gone.text()).not.toContain("Eden");
    await eContext.close();
    await p.e.dispose();
  });

  /** Opens the Reset or Delete confirmation and presses its main button. */
  const confirmChange = async (page: Page, which: "reset" | "delete") => {
    await page.getByRole("button", { name: which === "reset" ? /Reset to 0–0/ : /Delete rivalry/ }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: which === "reset" ? "Reset to 0–0" : "Delete rivalry" }).click();
  };
  const scoreThatIsSaved = async (page: Page, value: string) => {
    await page.getByRole("button", { name: "Edit score" }).click();
    await page.getByLabel("You", { exact: true }).fill(value);
    await page.getByRole("button", { name: "Save score" }).click();
  };

  test("21.20 failures › offline typed score changes nothing and can be tried again", async ({ page, context, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await page.getByRole("button", { name: "Edit score" }).click();
    await page.getByLabel("You", { exact: true }).fill("5");
    await context.setOffline(true);
    await page.getByRole("button", { name: "Save score" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Not saved." })).toContainText("The score is still 0–0");
    await expect(page.locator(".hero .num").first()).toHaveText("0");
    await context.setOffline(false);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".hero .num").first()).toHaveText("5");
    await p.e.dispose();
  });

  test("21.20 failures › offline reset changes nothing and can be tried again", async ({ page, context, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
    await page.goto(`/rivalries/${p.id}`);
    await page.getByRole("button", { name: /Reset to 0–0/ }).click();
    await context.setOffline(true);
    await page.getByRole("alertdialog").getByRole("button", { name: "Reset to 0–0" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("Nothing was reset. Check your connection");
    await context.setOffline(false);
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([1, 0]);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".toast")).toContainText("Reset to 0–0");
    await expect(page.locator(".hero .num").first()).toHaveText("0");
    await p.e.dispose();
  });

  test("21.20 failures › offline delete changes nothing and can be tried again", async ({ page, context, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await page.getByRole("button", { name: /Delete rivalry/ }).click();
    await context.setOffline(true);
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete rivalry" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("Nothing was deleted. Check your connection");
    await context.setOffline(false);
    expect((await p.a.get(`/rivalries/${p.id}`)).status()).toBe(200);
    await page.getByRole("button", { name: "Try again" }).click();
    await page.waitForURL("**/rivalries");
    await expect(page.locator(".toast")).toContainText("deleted");
    const gone = await p.a.get(`/rivalries/${p.id}`);
    const never = await p.a.get(`/rivalries/00000000-0000-4000-8000-000000000000`);
    expect(gone.status()).toBe(never.status());
    expect(await gone.text()).not.toContain("Eden");
    await p.e.dispose();
  });

  test("21.21 failures › server error on a typed score changes nothing", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await page.route(`**/api/rivalries/${p.id}/typed-score`, (route) => route.fulfill({ status: 500, body: "{}" }));
    await scoreThatIsSaved(page, "5");
    await expect(page.getByRole("alert").filter({ hasText: "Not saved." })).toContainText("Something went wrong on our side");
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([0, 0]);
    await page.unroute(`**/api/rivalries/${p.id}/typed-score`);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".hero .num").first()).toHaveText("5");
    await p.e.dispose();
  });

  test("21.21 failures › server error on a reset changes nothing", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() });
    await page.goto(`/rivalries/${p.id}`);
    await page.route(`**/api/rivalries/${p.id}/reset`, (route) => route.fulfill({ status: 500, body: "{}" }));
    await confirmChange(page, "reset");
    await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("Something went wrong on our side");
    expect(score(await text(p.a, `/rivalries/${p.id}`))).toEqual([1, 0]);
    await page.unroute(`**/api/rivalries/${p.id}/reset`);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".toast")).toContainText("Reset to 0–0");
    await p.e.dispose();
  });

  test("21.21 failures › server error on a delete changes nothing", async ({ page, playwright, baseURL }) => {
    const p = await pair(page.context().request, playwright, baseURL);
    await page.goto(`/rivalries/${p.id}`);
    await page.route(`**/api/rivalries/${p.id}`, (route) => (route.request().method() === "DELETE" ? route.fulfill({ status: 500, body: "{}" }) : route.continue()));
    await confirmChange(page, "delete");
    await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("Something went wrong on our side");
    expect((await p.a.get(`/rivalries/${p.id}`)).status()).toBe(200);
    await p.e.dispose();
  });

  // A request that never gets an answer: the browser gives up after 15 seconds and says so.
  test.describe("time-out", () => {
    test.setTimeout(60_000);
    const never = () => new Promise<void>(() => undefined);

    test("21.21 failures › time-out on a typed score changes nothing", async ({ page, playwright, baseURL }) => {
      const p = await pair(page.context().request, playwright, baseURL);
      await page.goto(`/rivalries/${p.id}`);
      await page.route(`**/api/rivalries/${p.id}/typed-score`, never);
      await scoreThatIsSaved(page, "5");
      await expect(page.getByRole("alert").filter({ hasText: "Not saved." })).toContainText("We didn’t get an answer in time", { timeout: 25_000 });
      await p.e.dispose();
    });

    test("21.21 failures › time-out on a reset changes nothing", async ({ page, playwright, baseURL }) => {
      const p = await pair(page.context().request, playwright, baseURL);
      await page.goto(`/rivalries/${p.id}`);
      await page.route(`**/api/rivalries/${p.id}/reset`, never);
      await confirmChange(page, "reset");
      await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("We didn’t get an answer in time", { timeout: 25_000 });
      await p.e.dispose();
    });

    test("21.21 failures › time-out on a delete changes nothing", async ({ page, playwright, baseURL }) => {
      const p = await pair(page.context().request, playwright, baseURL);
      await page.goto(`/rivalries/${p.id}`);
      await page.route(`**/api/rivalries/${p.id}`, (route) => (route.request().method() === "DELETE" ? never() : route.continue()));
      await confirmChange(page, "delete");
      await expect(page.getByRole("alert").filter({ hasText: "Not done." })).toContainText("We didn’t get an answer in time", { timeout: 25_000 });
      await p.e.dispose();
    });
  });
});
