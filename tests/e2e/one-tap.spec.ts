import { chromium, expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// PST-1b one-tap game logging (KAS-1724), test script steps 20.1 to 20.13.
// The first group drives the app over HTTP, the way the page's requests do. The second needs Chromium; where none is
// available (set E2E_CHROMIUM to one) it is skipped, not failed.

const today = new Date().toISOString().slice(0, 10);
const tap = (over: Record<string, unknown> = {}) => ({ winner: "me", gameType: "8-ball", playedOn: today, ...over });

async function start(request: APIRequestContext, rival: string) {
  const response = await post(request, "/api/rivalries", { rival });
  return new URL(response.headers().location).pathname.split("/")[2];
}

test.describe("one-tap logging over HTTP", () => {
  test("20.4 20.7 a game with only a winner, a type and a day is saved, counted and listed as 'Tap to add details'", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    const saved = await request.post(`/api/rivalries/${id}/games`, { data: tap() });
    expect(saved.status()).toBe(201);
    const page = await (await request.get(`/rivalries/${id}`)).text();
    expect(page).toContain("You lead by 1 after 1 game");
    expect(page).toContain("Tap to add details");
    expect(page).not.toContain("The Royal");
  });

  test("20.11 the score page shows Not recorded rows that add up to the score, and none when every game has details", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    const first = await request.post(`/api/rivalries/${id}/games`, { data: tap() });
    const html = await (await request.get(`/rivalries/${id}/score`)).text();
    expect(html.match(/data-row="Not recorded"/g)?.length).toBe(2); // by venue, how games were won
    const gameId = ((await first.json()) as { gameId: string }).gameId;
    const filled = await request.patch(`/api/rivalries/${id}/games/${gameId}`, { data: tap({ venueName: "The Royal", wonBy: "clean_black", fill: true }) });
    expect(filled.status()).toBe(200);
    const after = await (await request.get(`/rivalries/${id}/score`)).text();
    expect(after).not.toContain('data-row="Not recorded"');
    expect(after).toContain("The Royal");
  });

  test("20.6 the page opens on the type of the last game, and the address still wins", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("No games yet. Tap who won the first one.");
    await request.post(`/api/rivalries/${id}/games`, { data: tap({ gameType: "9-ball" }) });
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("You lead by 1 after 1 game");
    expect(await (await request.get(`/rivalries/${id}?type=8-ball`)).text()).toContain("No games yet. Tap who won the first one.");
  });

  test("20.10 the same save key never counts twice", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    const saveKey = "0b1d6f1e-5b7a-4d2c-9f55-2a4b8f0c7e21";
    const one = await request.post(`/api/rivalries/${id}/games`, { data: tap({ saveKey }) });
    const two = await request.post(`/api/rivalries/${id}/games`, { data: tap({ saveKey }) });
    expect(one.status()).toBe(201);
    expect(two.status()).toBe(201);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("You lead by 1 after 1 game");
  });

  test("20.13 a game with no details can be deleted and brought back", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    const gameId = ((await (await request.post(`/api/rivalries/${id}/games`, { data: tap() })).json()) as { gameId: string }).gameId;
    expect((await request.delete(`/api/rivalries/${id}/games/${gameId}`)).status()).toBe(200);
    expect(await (await request.get(`/rivalries/${id}?type=8-ball`)).text()).toContain("No games yet. Tap who won the first one.");
    expect((await request.post(`/api/rivalries/${id}/games/${gameId}/undo`)).status()).toBe(200);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("You lead by 1 after 1 game");
  });
});

test.describe("one-tap logging in a browser", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeAll(async () => {
    try {
      await (await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined })).close();
    } catch {
      test.skip(true, "no Chromium installed here");
    }
  });

  async function open(page: Page) {
    const request = page.context().request;
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const id = await start(request, "Eden");
    await page.goto(`/rivalries/${id}`);
    return id;
  }
  const yourScore = (page: Page) => page.locator(".hero .side").first().locator(".num");
  const rivalScore = (page: Page) => page.locator(".hero .side").nth(1).locator(".num");

  test("20.1 20.2 the score goes up within 300 ms while the save is held, and the page stays put", async ({ page }) => {
    await open(page);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/rivalries/*/games", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await held;
      await route.continue();
    });
    await page.waitForLoadState("networkidle");
    let loads = 0;
    page.on("framenavigated", () => (loads += 1));
    const before = page.url();
    const button = page.getByRole("button", { name: "I won" });
    await button.click();
    await expect(yourScore(page)).toHaveText("1", { timeout: 300 });
    await expect(page.locator(".state")).toContainText("You lead by 1 after 1 game");
    await expect(page.locator("section.details")).toContainText("Your win is counted.");
    expect(page.url()).toBe(before);
    expect(loads).toBe(0);
    expect(await page.locator('[role="dialog"], dialog[open]').count()).toBe(0);
    await expect(button).toBeFocused();
    release();
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.3 the rival's button counts for the rival, and the ways of winning name whoever lost", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Eden won" }).click();
    await expect(rivalScore(page)).toHaveText("1");
    await expect(page.locator("section.details")).toContainText("Eden’s win is counted.");
    await expect(page.getByRole("button", { name: "You potted the black early" })).toBeVisible();
  });

  test("20.4 20.5 details are optional, saved on their own, and show after a reload", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    const details = page.locator("section.details");
    await expect(details.getByRole("button", { name: "8-ball" })).toHaveAttribute("aria-pressed", "true");
    await details.getByRole("button", { name: "+ New venue" }).click();
    await details.getByLabel("New venue").fill("The Royal");
    await details.getByRole("button", { name: "Add" }).click();
    await details.getByRole("button", { name: "Clean black" }).click();
    await expect(details).toContainText("Saved: 8-ball at The Royal, clean black.");
    await page.reload();
    await expect(page.locator("li.day")).toContainText("The Royal");
    await expect(page.locator("button.row").first()).toContainText("Clean black");
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.6 changing the game type in the details moves the game and the switch to that type", async ({ page }) => {
    const id = await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    const details = page.locator("section.details");
    await details.getByRole("button", { name: "9-ball" }).click();
    await expect(page).toHaveURL(new RegExp(`/rivalries/${id}\\?type=9-ball`));
    await expect(page.locator(".switch a[aria-current=true]")).toHaveText("9-ball");
    await expect(yourScore(page)).toHaveText("1");
    await expect(details).toContainText("Saved: 9-ball.");
    await details.getByRole("button", { name: "Sank the 9-ball" }).click();
    await expect(details).toContainText("Saved: 9-ball, sank the 9-ball.");
    await page.goto(`/rivalries/${id}?type=8-ball`);
    await expect(yourScore(page)).toHaveText("0");
  });

  test("20.6 the switch and the score move to the new type at once, with the win in it, while the save is held", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    await expect(yourScore(page)).toHaveText("1");
    await page.waitForLoadState("networkidle");
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/rivalries/*/games/*", async (route) => {
      if (route.request().method() !== "PATCH") return route.continue();
      await held;
      await route.continue();
    });
    const details = page.locator("section.details");
    await details.getByRole("button", { name: "9-ball" }).click();
    await expect(page.locator(".switch a[aria-current=true]")).toHaveText("9-ball", { timeout: 300 });
    await expect(yourScore(page)).toHaveText("1", { timeout: 300 });
    release();
    await expect(details).toContainText("Saved: 9-ball.");
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.6 F2: a type change after the page has refreshed still counts the win in the new type", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    await expect(yourScore(page)).toHaveText("1");
    await page.waitForLoadState("networkidle");
    const details = page.locator("section.details");
    await details.getByRole("button", { name: "9-ball" }).click();
    await expect(page.locator(".switch a[aria-current=true]")).toHaveText("9-ball", { timeout: 300 });
    await expect(yourScore(page)).toHaveText("1", { timeout: 300 });
    await expect(details).toContainText("Saved: 9-ball.");
    await page.waitForLoadState("networkidle");
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.6 a failed type change puts the switch and the score back, with the existing message", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    await expect(yourScore(page)).toHaveText("1");
    await page.waitForLoadState("networkidle");
    await page.route("**/api/rivalries/*/games/*", (route) => (route.request().method() === "PATCH" ? route.fulfill({ status: 500, json: { error: "x" } }) : route.continue()));
    const details = page.locator("section.details");
    await details.getByRole("button", { name: "9-ball" }).click();
    await expect(details).toContainText("Couldn’t save the game type.");
    await expect(page.locator(".switch a[aria-current=true]")).toHaveText("8-ball");
    await expect(details.getByRole("button", { name: "8-ball" })).toHaveAttribute("aria-pressed", "true");
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.5 F7: a pub typed in the details shows as the chosen chip once the list has refreshed", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    const details = page.locator("section.details");
    await details.getByRole("button", { name: "+ New venue" }).click();
    await details.getByLabel("New venue").fill("The Royal");
    await details.getByRole("button", { name: "Add" }).click();
    await expect(details).toContainText("Saved: 8-ball at The Royal.");
    await expect(details.getByRole("button", { name: "The Royal" })).toHaveAttribute("aria-pressed", "true");
    await expect(details.getByRole("button", { name: "The Royal" })).toHaveCount(1);
  });

  test("20.4 Done with nothing chosen leaves the game counted", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    await page.locator("section.details").getByRole("button", { name: "Done" }).click();
    await expect(page.locator("section.details")).toBeHidden();
    await page.reload();
    await expect(yourScore(page)).toHaveText("1");
    await expect(page.locator("button.row").first()).toContainText("Tap to add details");
  });

  test("20.8 20.10 a failed save takes the point back, says so, and Try again reuses the save key", async ({ page }) => {
    await open(page);
    const keys: string[] = [];
    let fail = true;
    await page.route("**/api/rivalries/*/games", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      keys.push((route.request().postDataJSON() as { saveKey: string }).saveKey);
      if (fail) return route.abort("connectionfailed");
      await route.continue();
    });
    await page.getByRole("button", { name: "I won" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Not saved." })).toContainText("Your win isn’t counted");
    await expect(yourScore(page)).toHaveText("0");
    await expect(page.locator("button.row")).toHaveCount(0);
    fail = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(yourScore(page)).toHaveText("1", { timeout: 300 });
    await expect(page.locator("section.details")).toBeVisible();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    await page.reload();
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.9 a game whose answer is lost and is then retried is counted once", async ({ page }) => {
    await open(page);
    let first = true;
    await page.route("**/api/rivalries/*/games", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      if (first) {
        first = false;
        await route.fetch(); // the server saves it; the answer never reaches the page
        return route.abort("connectionfailed");
      }
      await route.continue();
    });
    await page.getByRole("button", { name: "I won" }).click();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(yourScore(page)).toHaveText("1");
    await page.reload();
    await expect(yourScore(page)).toHaveText("1");
  });

  test("20.1 two quick taps on one button count once, two taps a moment apart count twice", async ({ page }) => {
    await open(page);
    const button = page.getByRole("button", { name: "I won" });
    await button.click();
    await button.click();
    await expect(yourScore(page)).toHaveText("1");
    await page.waitForTimeout(1100);
    await button.click();
    await expect(yourScore(page)).toHaveText("2");
    await page.reload();
    await expect(yourScore(page)).toHaveText("2");
  });

  test("20.13 Undo in the details takes the game back out, even while the save is still on its way", async ({ page }) => {
    await open(page);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/rivalries/*/games", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await held;
      await route.continue();
    });
    await page.getByRole("button", { name: "I won" }).click();
    await page.locator("section.details").getByRole("button", { name: "Undo" }).click();
    await expect(yourScore(page)).toHaveText("0");
    await expect(page.locator("section.details")).toBeHidden();
    await expect(page.getByRole("button", { name: "I won" })).toBeFocused();
    release();
    await page.waitForTimeout(1500);
    await page.reload();
    await expect(yourScore(page)).toHaveText("0");
  });

  test("20.12 a game with no details can be edited and deleted from its row", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "I won" }).click();
    await page.locator("section.details").getByRole("button", { name: "Done" }).click();
    await page.reload();
    await page.locator("button.row").first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.locator(".sum")).toHaveText("You won.");
    await sheet.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator(".toast")).toContainText("Changes saved");
    await page.locator("button.row").first().click();
    await page.getByRole("button", { name: "Delete game" }).click();
    await expect(page.locator(".toast")).toContainText("Game deleted");
    await expect(yourScore(page)).toHaveText("0");
    await page.locator(".toast").getByRole("button", { name: "Undo" }).click();
    await expect(yourScore(page)).toHaveText("1");
  });
});
