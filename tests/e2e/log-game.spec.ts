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

  test("2.1a a game logged before the rival joins shows, counts, and the rival sees it after joining", async ({ request, playwright, baseURL }) => {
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

  test("7.2 the 8-ball and 9-ball views keep their games apart, each with its own ways of winning", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    await log(request, id, royal);
    expect((await log(request, id, { ...royal, gameType: "9-ball", wonBy: "sank_nine" })).status()).toBe(201);
    const nine = await (await request.get(`/rivalries/${id}?type=9-ball`)).text();
    expect(nine).toContain("You lead by 1 after 1 game");
    expect(nine).toContain("Sank the 9-ball");
    expect(nine).not.toContain("Clean black");
    // The page opens on the type of the last game logged (PST-1b), so the 8-ball view is asked for by name.
    expect(await (await request.get(`/rivalries/${id}?type=8-ball`)).text()).not.toContain("Sank the 9-ball");

    // A way of winning from the other game is refused.
    expect((await log(request, id, { ...royal, wonBy: "sank_nine" })).status()).toBe(400);
    expect((await log(request, id, { ...royal, gameType: "9-ball", wonBy: "clean_black" })).status()).toBe(400);
  });

  test("4.2 a venue typed again with other capitals or spaces is the same venue", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    for (const typed of ["The Royal", "the royal", "THE ROYAL", "  The Royal  "]) expect((await log(request, id, { ...royal, venueName: typed })).status(), typed).toBe(201);
    const names = await withDatabase(async (client) => (await client.query("select name from venues where rivalry_id = $1", [id])).rows.map((row) => row.name));
    expect(names).toEqual(["The Royal"]);
    const html = await (await request.get(`/rivalries/${id}`)).text();
    expect(html).toContain("You lead by 4 after 4 games");
  });

  test("3.4 14.2 a save that is refused says so and nothing appears as logged", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    for (const bad of [{ ...royal, wonBy: "sank_nine" }, { ...royal, venueName: "x".repeat(81) }, { ...royal, winner: "nobody" }, { ...royal, playedOn: "soon" }]) {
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

test.describe("scores", () => {
  const table: [string, string, string, string, string][] = [
    // winner, venue, type, won by, logged by ("a" or "b")
    ["a", "The Royal", "8-ball", "clean_black", "a"],
    ["b", "The Royal", "8-ball", "black_potted_early", "a"],
    ["a", "Kings Cue", "8-ball", "foul_on_black", "b"],
    ["a", "The Royal", "8-ball", "clean_black", "b"],
    ["b", "Kings Cue", "8-ball", "conceded", "a"],
    ["a", "the royal", "8-ball", "other", "a"],
  ];

  test("5.1 6.1 the rival's next load shows the game and the new score (check 5), and the numbers match the tally (check 6)", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id, path } = await start(request, "Blair");
    const blair = await playwright.request.newContext({ baseURL });
    await signUp(blair, "Blair QA", uniqueEmail("blair"));
    await post(blair, `/api${path}`, {});

    const session = { a: request, b: blair };
    for (const [winner, venueName, gameType, wonBy, by] of table) {
      const sender = session[by as "a" | "b"];
      const winnerSeenBySender = winner === by ? "me" : "rival";
      expect((await log(sender, id, { winner: winnerSeenBySender, gameType, wonBy, venueName, playedOn: royal.playedOn })).status()).toBe(201);
    }

    // Check 5: A saves G7 (9-ball, B's win); B's very next load of the 9-ball page has it, and nothing is cached.
    const before = await blair.get(`/rivalries/${id}?type=9-ball`);
    expect(before.headers()["cache-control"] ?? "").not.toMatch(/s-maxage|max-age=[1-9]/);
    expect(await before.text()).toContain("No 9-ball games yet.");
    expect((await log(request, id, { ...royal, venueName: "Kings Cue", winner: "rival", gameType: "9-ball", wonBy: "sank_nine" })).status()).toBe(201);
    const started = Date.now();
    const after = await (await blair.get(`/rivalries/${id}?type=9-ball`)).text();
    expect(Date.now() - started).toBeLessThan(5000);
    expect(after).toContain("You lead by 1 after 1 game");
    expect(after).toContain("You won");

    // Check 6, on the score page, for each player: the script's G1 to G6 (8-ball view), unchanged by G7.
    const forB = await (await blair.get(`/rivalries/${id}/score`)).text();
    expect(forB).toContain("Alex QA leads by 2 after 6 games");
    for (const heading of ["By venue", "How games were won"]) expect(forB).toContain(heading);
    const row = (html: string, label: string) => html.match(new RegExp(`data-row="${label}"[^>]*><span class="l[^"]*">(\\d+)</span><span class="lbl">[^<]*</span><span class="r[^"]*">(\\d+)</span>`))?.slice(1).map(Number);
    expect(row(forB, "The Royal")).toEqual([1, 3]);
    expect(row(forB, "Kings Cue")).toEqual([1, 1]);
    expect(row(forB, "Clean black")).toEqual([0, 2]);
    expect(row(forB, "Black potted early")).toEqual([1, 0]);
    const forA = await (await request.get(`/rivalries/${id}/score`)).text();
    expect(row(forA, "The Royal")).toEqual([3, 1]);
    expect(row(forA, "Clean black")).toEqual([2, 0]);
    expect(row(forA, "Foul on the black")).toEqual([1, 0]);
    expect(row(forA, "Other")).toEqual([1, 0]);
    expect(row(forA, "Conceded")).toEqual([0, 1]);
    const nineForA = await (await request.get(`/rivalries/${id}/score?type=9-ball`)).text();
    expect(row(nineForA, "Kings Cue")).toEqual([0, 1]);
    expect(row(nineForA, "Sank the 9-ball")).toEqual([0, 1]);
    expect(nineForA).not.toContain('data-row="The Royal"');
    await blair.dispose();
  });

  test("7.1 19.10 the 9-ball score page lists only its own ways, and a game in one view is not in the other", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    await log(request, id, { ...royal, gameType: "9-ball", wonBy: "sank_nine" });
    const nine = await (await request.get(`/rivalries/${id}/score?type=9-ball`)).text();
    expect(nine).toContain("Sank the 9-ball");
    expect(nine).not.toContain("Clean black");
    const eight = await (await request.get(`/rivalries/${id}/score`)).text();
    expect(eight).toContain("No games yet.");
    expect(eight).not.toContain("Sank the 9-ball");
  });

  test("the page lists the latest five games, and \"All N games\" lists every one", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    for (let i = 0; i < 7; i += 1) await log(request, id, royal);
    const latest = await (await request.get(`/rivalries/${id}`)).text();
    expect(latest).toContain("Latest games");
    expect(latest.match(/class="game mine"/g)).toHaveLength(5);
    expect(latest).toContain("All 7 games");
    const all = await (await request.get(`/rivalries/${id}?all=1`)).text();
    expect(all.match(/class="game mine"/g)).toHaveLength(7);
    expect(all).not.toContain("All 7 games");
  });

  test("12.1 a third player gets no numbers from the score page", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id } = await start(request, "Blair");
    await log(request, id, royal);
    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));
    const page = await (await casey.get(`/rivalries/${id}/score`)).text();
    expect(page).toContain("You don’t have access to this rivalry");
    expect(page).not.toContain("The Royal");
    expect(page).not.toContain("Clean black");
    expect(page).not.toContain("Blair");
    await casey.dispose();
  });
});
