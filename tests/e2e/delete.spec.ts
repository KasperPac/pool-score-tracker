import { expect, test, type APIRequestContext } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// Delete and Undo over HTTP, the way the sheet's and the bar's requests do (check 10, check 12 for deletes).
// The sheet's and bar's taps, focus and 8-second timing are QA's `manual` steps.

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

test.describe("delete", () => {
  test("10.1 undo straight after restores the game", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    const url = `/api/rivalries/${id}/games/${gameId}`;
    expect((await blair.delete(url)).status()).toBe(200);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("No games yet. Tap who won the first one.");
    expect((await blair.post(`${url}/undo`)).status()).toBe(200);
    for (const player of [request, blair]) {
      const html = await (await player.get(`/rivalries/${id}`)).text();
      expect(html).toContain("after 1 game");
      expect(html).toContain("The Royal");
    }
    await blair.dispose();
  });

  test("10.3 a deleted game leaves every score", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    expect((await request.delete(`/api/rivalries/${id}/games/${gameId}`)).status()).toBe(200);
    for (const player of [request, blair]) {
      const html = await (await player.get(`/rivalries/${id}`)).text();
      expect(html).toContain("No games yet. Tap who won the first one.");
      expect(html).not.toContain("By venue");
      expect(html).not.toContain("clean black");
    }
    // Deleting again, or editing the deleted game, is a plain 404 and recreates nothing.
    expect((await request.delete(`/api/rivalries/${id}/games/${gameId}`)).status()).toBe(404);
    expect((await blair.patch(`/api/rivalries/${id}/games/${gameId}`, { data: royal })).status()).toBe(404);
    expect(await (await blair.get(`/rivalries/${id}`)).text()).toContain("No games yet");
    await blair.dispose();
  });
});

test.describe("access", () => {
  test("12.2 a non-member can't add, edit or delete", async ({ request, playwright, baseURL }) => {
    const { id, blair, gameId } = await pair(request, playwright, baseURL);
    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));
    const url = `/api/rivalries/${id}/games/${gameId}`;
    expect((await casey.post(`/api/rivalries/${id}/games`, { data: royal })).status()).toBe(404);
    expect((await casey.patch(url, { data: royal })).status()).toBe(404);
    expect((await casey.delete(url)).status()).toBe(404);
    await request.delete(url);
    expect((await casey.post(`${url}/undo`)).status()).toBe(404);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("No games yet");
    await casey.dispose();
    await blair.dispose();
  });
});
