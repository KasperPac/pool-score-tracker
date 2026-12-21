import { expect, test, type APIRequestContext } from "@playwright/test";
import { post, signUp, uniqueEmail, withDatabase } from "./helpers";

// These drive the app over HTTP, the way the log sheet's one request does. The sheet itself needs a real
// browser (taps, the offline switch); that is QA's run of the script's `manual` steps, see docs/test-scripts/PST-1.md.

async function start(request: APIRequestContext, rival: string) {
  const response = await post(request, "/api/rivalries", { rival });
  const location = new URL(response.headers().location);
  const id = location.pathname.split("/")[2];
  const page = await (await request.get(`${location.pathname}${location.search}`)).text();
  const link = page.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "";
  return { id, path: new URL(link).pathname };
}

const royal = { winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: new Date().toISOString().slice(0, 10) };
const log = (request: APIRequestContext, id: string, body: Record<string, unknown>) => request.post(`/api/rivalries/${id}/games`, { data: body });

test.describe("log game", () => {
  test("the rivalry page offers both winner buttons, before the rival has joined", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    const html = await (await request.get(`/rivalries/${id}`)).text();
    expect(html).toContain("I won");
    expect(html).toContain("Blair");
    expect(html).toContain("No games yet. Tap who won the first one.");
    expect(html).toContain("Blair hasn’t joined yet. You can log games now; Blair sees them after joining.");
  });

  test("a game logged before the rival joins shows, counts, and the rival sees it after joining", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id, path } = await start(request, "Blair");

    const saved = await log(request, id, royal);
    expect(saved.status()).toBe(201);
    const page = await (await request.get(`/rivalries/${id}`)).text();
    expect(page).toContain("You lead by 1 after 1 game");
    expect(page).toContain(", The Royal");
    expect(page).toContain("You won");
    expect(page).toContain("Clean black");

    const blair = await playwright.request.newContext({ baseURL });
    await signUp(blair, "Blair QA", uniqueEmail("blair"));
    await post(blair, `/api${path}`, {});
    const theirs = await (await blair.get(`/rivalries/${id}`)).text();
    expect(theirs).toContain("Alex QA leads by 1 after 1 game");
    expect(theirs).toContain("Alex QA won");

    // The rival logs too; each sees the other's game from their own side.
    expect((await log(blair, id, { ...royal, winner: "me", wonBy: "other", venueName: "Kings Cue" })).status()).toBe(201);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("Level after 2 games");
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("Blair QA won");
    await blair.dispose();
  });

  test("the 8-ball and 9-ball views keep their games apart, each with its own ways of winning", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    await log(request, id, royal);
    expect((await log(request, id, { ...royal, gameType: "9-ball", wonBy: "sank_nine" })).status()).toBe(201);
    const nine = await (await request.get(`/rivalries/${id}?type=9-ball`)).text();
    expect(nine).toContain("You lead by 1 after 1 game");
    expect(nine).toContain("Sank the 9-ball");
    expect(nine).not.toContain("Clean black");
    expect(await (await request.get(`/rivalries/${id}`)).text()).not.toContain("Sank the 9-ball");

    // A way of winning from the other game is refused.
    expect((await log(request, id, { ...royal, wonBy: "sank_nine" })).status()).toBe(400);
    expect((await log(request, id, { ...royal, gameType: "9-ball", wonBy: "clean_black" })).status()).toBe(400);
  });

  test("a venue typed again with other capitals or spaces is the same venue", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    for (const typed of ["The Royal", "the royal", "THE ROYAL", "  The Royal  "]) expect((await log(request, id, { ...royal, venueName: typed })).status(), typed).toBe(201);
    const names = await withDatabase(async (client) => (await client.query("select name from venues where rivalry_id = $1", [id])).rows.map((row) => row.name));
    expect(names).toEqual(["The Royal"]);
    const html = await (await request.get(`/rivalries/${id}`)).text();
    expect(html).toContain("You lead by 4 after 4 games");
  });

  test("a save that is refused says so and nothing appears as logged", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    for (const bad of [{ ...royal, wonBy: undefined }, { ...royal, venueName: "   " }, { ...royal, winner: "nobody" }, { ...royal, playedOn: "soon" }]) {
      expect((await log(request, id, bad)).status(), JSON.stringify(bad)).toBe(400);
    }
    expect((await request.post(`/api/rivalries/${id}/games`, { data: "not json", headers: { "content-type": "application/json" } })).status()).toBe(400);
    const html = await (await request.get(`/rivalries/${id}`)).text();
    expect(html).toContain("No games yet. Tap who won the first one.");
    expect(html).not.toContain("The Royal");

    // Signed out, and a stranger, and another site: refused, nothing written.
    const visitor = await playwright.request.newContext({ baseURL });
    expect((await log(visitor, id, royal)).status()).toBe(401);
    await signUp(visitor, "Casey QA", uniqueEmail("casey"));
    expect((await log(visitor, id, royal)).status()).toBe(404);
    expect((await request.post(`/api/rivalries/${id}/games`, { data: royal, headers: { origin: "https://example.test" } })).status()).toBe(403);
    await visitor.dispose();
    const count = await withDatabase(async (client) => Number((await client.query("select count(*) from games where rivalry_id = $1", [id])).rows[0].count));
    expect(count).toBe(0);
  });
});
