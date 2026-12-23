import { expect, test, type APIRequestContext } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// PST-2 part 1 (KAS-1904): the server side over HTTP, as the screens' requests will use it. Test names start with the step number of
// docs/test-scripts/PST-2.md. No browser: the screens come in a later task.

const today = new Date().toISOString().slice(0, 10);
const game = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", venueName: "The Royal", playedOn: today, ...over });

type Playwright = { request: { newContext: (o: { baseURL?: string }) => Promise<APIRequestContext> } };

async function newPlayer(playwright: Playwright, baseURL: string | undefined, name: string): Promise<APIRequestContext> {
  const context = await playwright.request.newContext({ baseURL });
  await signUp(context, name, uniqueEmail(name.split(" ")[0]));
  return context;
}

/** A starts a rivalry typing "Eden"; E (Eden QA) joins by the invite link. */
async function pair(request: APIRequestContext, playwright: Playwright, baseURL: string | undefined) {
  await signUp(request, "Alex QA", uniqueEmail("alex"));
  const start = await post(request, "/api/rivalries", { rival: "Eden" });
  const location = new URL(start.headers().location);
  const id = location.pathname.split("/")[2];
  const page = await (await request.get(`${location.pathname}${location.search}`)).text();
  const path = new URL(page.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "").pathname;
  const e = await newPlayer(playwright, baseURL, "Eden QA");
  await post(e, `/api${path}`, {});
  return { id, a: request, e };
}

test.describe("PST-2 part 1 over HTTP", () => {
  test("22.16 house rules › saved by one player, read by the other, bad values refused", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const empty = await p.e.get(`/api/rivalries/${p.id}/house-rules`);
    expect(empty.status()).toBe(200);
    expect(((await empty.json()) as { rules: { set: boolean } }).rules.set).toBe(false);

    const saved = await p.a.put(`/api/rivalries/${p.id}/house-rules`, { data: { foul: "ball_in_hand", blackOnBreak: "rerack", ownRules: "Blair's break 🎱\nno jumps" } });
    expect(saved.status()).toBe(200);
    const seen = (await (await p.e.get(`/api/rivalries/${p.id}/house-rules`)).json()) as { rules: Record<string, unknown> };
    expect(seen.rules).toMatchObject({ set: true, foul: "ball_in_hand", blackOnBreak: "rerack", ownRules: "Blair's break 🎱\nno jumps", changedBy: { you: false, name: "Alex QA" } });

    const refused = await p.e.put(`/api/rivalries/${p.id}/house-rules`, { data: { foul: "three_shots" } });
    expect(refused.status()).toBe(400);
    const tooLong = await p.e.put(`/api/rivalries/${p.id}/house-rules`, { data: { ownRules: "x".repeat(501) } });
    expect(tooLong.status()).toBe(400);
    const unchanged = (await (await p.a.get(`/api/rivalries/${p.id}/house-rules`)).json()) as { rules: Record<string, unknown> };
    expect(unchanged.rules).toMatchObject({ foul: "ball_in_hand", changedBy: { you: true } });
  });

  test("22.18 who broke › break and dish for a breaker who lost is refused with nothing saved", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const bad = await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ winner: "rival", brokeBy: "me", breakAndDish: true }) });
    expect(bad.status()).toBe(400);
    const none = await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ breakAndDish: true }) });
    expect(none.status()).toBe(400);
    const good = await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ brokeBy: "me", breakAndDish: true }) });
    expect(good.status()).toBe(201);
    const { gameId } = (await good.json()) as { gameId: string };
    const lost = await p.a.patch(`/api/rivalries/${p.id}/games/${gameId}`, { data: game({ winner: "rival", brokeBy: "me", breakAndDish: true }) });
    expect(lost.status()).toBe(400);
    const standings = (await (await p.e.get(`/api/rivalries/${p.id}/standings`)).json()) as { "8-ball": { breaks: unknown; last10: unknown[] } };
    expect(standings["8-ball"].last10).toHaveLength(1);
    expect(standings["8-ball"].breaks).toEqual({ you: { broke: 0, won: 0, breakAndDish: 0 }, rival: { broke: 1, won: 1, breakAndDish: 1 }, notRecorded: 0 });
  });

  test("22.13 badges › the logger's answer names the badge the game earned", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    let last: { badges: { label: string }[] } = { badges: [] };
    for (let tap = 0; tap < 3; tap++) last = (await (await p.a.post(`/api/rivalries/${p.id}/games`, { data: game() })).json()) as typeof last;
    expect(last.badges.map((badge) => badge.label)).toEqual(["3 in a row"]);
  });

  test("22.28 access › a stranger and a signed-out visitor get nothing of the rivalry", async ({ request, playwright, baseURL }) => {
    const p = await pair(request, playwright, baseURL);
    const made = await p.a.post(`/api/rivalries/${p.id}/games`, { data: game({ note: "secret note", brokeBy: "me" }) });
    const { gameId } = (await made.json()) as { gameId: string };
    await p.a.put(`/api/rivalries/${p.id}/house-rules`, { data: { ownRules: "secret rules" } });

    const stranger = await newPlayer(playwright, baseURL, "Casey QA");
    const fake = "00000000-0000-4000-8000-000000000000";
    for (const path of ["house-rules", "standings"]) {
      const real = await stranger.get(`/api/rivalries/${p.id}/${path}`);
      const none = await stranger.get(`/api/rivalries/${fake}/${path}`);
      expect(real.status(), path).toBe(404);
      expect(await real.text(), path).toBe(await none.text());
    }
    const write = await stranger.put(`/api/rivalries/${p.id}/house-rules`, { data: { ownRules: "mine" } });
    expect(write.status()).toBe(404);
    const edit = await stranger.patch(`/api/rivalries/${p.id}/games/${gameId}`, { data: game({ note: "hacked", brokeBy: "rival" }) });
    expect(edit.status()).toBe(404);
    expect(await edit.text()).not.toContain("secret");

    const visitor = await playwright.request.newContext({ baseURL });
    for (const path of ["house-rules", "standings"]) expect((await visitor.get(`/api/rivalries/${p.id}/${path}`)).status(), path).toBe(401);
    expect((await visitor.put(`/api/rivalries/${p.id}/house-rules`, { data: { ownRules: "mine" } })).status()).toBe(401);
    const after = (await (await p.e.get(`/api/rivalries/${p.id}/house-rules`)).json()) as { rules: { ownRules: string } };
    expect(after.rules.ownRules).toBe("secret rules");
  });
});
