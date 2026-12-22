import { chromium, expect, test } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// The undo bar in a real browser (step 19.13, check 10): its text, Undo, and its 8-second window.
// It needs Chromium; where none is installed (the build sandbox has none) the test is skipped, not failed.

const today = new Date().toISOString().slice(0, 10);
const game = { winner: "me", gameType: "8-ball", wonBy: "clean_black", venueName: "The Royal", playedOn: today };

test.describe("undo", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeAll(async () => {
    try {
      await (await chromium.launch()).close();
    } catch {
      test.skip(true, "no Chromium installed here");
    }
  });

  test("19.13 undo › bar text and 8-second window", async ({ page }) => {
    const request = page.context().request;
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const start = await post(request, "/api/rivalries", { rival: "Blair" });
    const location = new URL(start.headers().location);
    const id = location.pathname.split("/")[2];
    const saved = await request.post(`/api/rivalries/${id}/games`, { data: game });
    expect(saved.status()).toBe(201);

    const openAndDelete = async () => {
      await page.goto(`/rivalries/${id}`);
      await page.locator("button.row").first().click();
      await page.getByRole("button", { name: "Delete game" }).click();
    };

    // Delete, then Undo inside the window: the bar says "Game deleted" with Undo, and the game comes back.
    await openAndDelete();
    const bar = page.locator(".toast");
    await expect(bar).toContainText("Game deleted");
    await expect(bar.getByRole("button", { name: "Undo" })).toBeVisible();
    await expect(page.getByText("No games yet. Tap who won the first one.")).toBeVisible();
    // The bar's box doesn't overlap the two winner buttons, which stay tappable.
    const barBox = await bar.boundingBox();
    for (const button of await page.locator("main .winner").all()) {
      const box = await button.boundingBox();
      expect(barBox && box && (barBox.y >= box.y + box.height || barBox.y + barBox.height <= box.y)).toBe(true);
    }
    await bar.getByRole("button", { name: "Undo" }).click();
    await expect(bar).toBeHidden();
    await expect(page.locator("button.row")).toHaveCount(1);

    // The delete is at once: the row and the numbers are gone in the same moment the bar shows (step 10.1).
    await page.locator("button.row").first().click();
    await page.getByRole("button", { name: "Delete game" }).click();
    await expect(bar).toContainText("Game deleted");
    await expect(page.locator("button.row")).toHaveCount(0, { timeout: 500 });
    await bar.getByRole("button", { name: "Undo" }).click();
    await expect(page.locator("button.row")).toHaveCount(1);

    // Delete again and leave it: the bar goes after 8 seconds (7.5 to 9 allowed), and Undo is no longer offered.
    await page.locator("button.row").first().click();
    await page.getByRole("button", { name: "Delete game" }).click();
    await expect(bar).toBeVisible();
    const shown = Date.now();
    await expect(bar).toBeHidden({ timeout: 12_000 });
    const seconds = (Date.now() - shown) / 1000;
    expect(seconds).toBeGreaterThanOrEqual(7.5);
    expect(seconds).toBeLessThanOrEqual(9);
    await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  });

  test("19.13 undo › Game saved and Changes saved bars", async ({ page }) => {
    const request = page.context().request;
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const start = await post(request, "/api/rivalries", { rival: "Blair" });
    const id = new URL(start.headers().location).pathname.split("/")[2];
    expect((await request.post(`/api/rivalries/${id}/games`, { data: game })).status()).toBe(201);
    await page.goto(`/rivalries/${id}`);

    const bar = page.locator(".toast");
    await page.locator("button.row").first().click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(bar).toContainText("Changes saved");
    await expect(bar.getByRole("button", { name: "Undo" })).toBeVisible();
    await expect(bar).toBeHidden({ timeout: 12_000 });

    // A one-tap game has its own Undo, in the details block, not in the bar (PST-1b).
    await page.locator("main .winner").first().click();
    const details = page.locator("section.details");
    await expect(details).toContainText("Your win is counted.");
    await details.getByRole("button", { name: "Undo" }).click();
    await expect(details).toBeHidden();
    await expect(page.locator("button.row")).toHaveCount(1);
  });
});
