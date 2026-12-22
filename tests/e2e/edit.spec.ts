import { expect, test, type APIRequestContext } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// Edit a game over HTTP, the way the edit sheet's one request does (check 9). The sheet's taps and focus are QA's `manual` steps.

const today = new Date().toISOString().slice(0, 10);
const royal = { winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: today };

async function pair(request: APIRequestContext, playwright: { request: { newContext: (o: { baseURL?: string }) => Promise<APIRequestContext> } }, baseURL: string | undefined) {
  await signUp(request, "Alex QA", uniqueEmail("alex"));
  const start = await post(request, "/api/rivalries", { rival: "Blair" });
  const location = new URL(start.headers().location);
  const id = location.pathname.split("/")[2];
  const page = await (await request.get(`${location.pathname}${location.search}`)).text();
  const path = new URL(page.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "").pathname;
  const blair = await playwright.request.newContext({ baseURL });
  await signUp(blair, "Blair QA", uniqueEmail("blair"));
  await post(blair, `/api${path}`, {});
  const saved = await request.post(`/api/rivalries/${id}/games`, { data: royal });
  return { id, blair, gameId: ((await saved.json()) as { gameId: string }).gameId };
}

test.describe("edit", () => {
  test("9.1 19.14 changing the winner moves the win and marks edited by", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    const edited = await blair.patch(`/api/rivalries/${id}/games/${gameId}`, { data: { ...royal, winner: "me" } });
    expect(edited.status()).toBe(200);
    expect(await (await blair.get(`/rivalries/${id}`)).text()).toContain("You lead by 1 after 1 game");
    expect(await (await blair.get(`/rivalries/${id}`)).text()).toContain("edited by you");
    const theirs = await (await request.get(`/rivalries/${id}`)).text();
    expect(theirs).toContain("Blair QA leads by 1 after 1 game");
    expect(theirs).toContain("edited by Blair QA");
    await blair.dispose();
  });

  test("9.2 9.3 9.4 changing the venue, type and won-by moves the game", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    const edited = await request.patch(`/api/rivalries/${id}/games/${gameId}`, { data: { ...royal, venueName: "Kings Cue", gameType: "9-ball", wonBy: "sank_nine" } });
    expect(edited.status()).toBe(200);
    expect(await (await request.get(`/rivalries/${id}?type=8-ball`)).text()).toContain("No games yet. Tap who won the first one.");
    const nine = await (await blair.get(`/rivalries/${id}?type=9-ball`)).text();
    expect(nine).toContain("Kings Cue");
    expect(nine).toContain("edited by Alex QA");
    await blair.dispose();
  });

  test("7.3 12.2 a non-member and a bad won-by are refused, and nothing changes", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));
    expect((await casey.patch(`/api/rivalries/${id}/games/${gameId}`, { data: { ...royal, winner: "rival" } })).status()).toBe(404);
    expect((await request.patch(`/api/rivalries/${id}/games/${gameId}`, { data: { ...royal, wonBy: "sank_nine" } })).status()).toBe(400);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("You lead by 1 after 1 game");
    await casey.dispose();
    await blair.dispose();
  });
});
