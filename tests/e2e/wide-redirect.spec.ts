import { chromium, expect, test } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

// Design review m1: at 1000 px and wider the score page sends the user to the rivalry page.
// It needs Chromium; where none is installed the test is skipped, not failed.

test.describe("wide-screen score redirect", () => {
  test.beforeAll(async () => {
    try {
      await (await chromium.launch()).close();
    } catch {
      test.skip(true, "no Chromium installed here");
    }
  });

  for (const [width, redirected] of [[1000, true], [999, false]] as const) {
    test(`m1 score page at ${width} px ${redirected ? "goes to the rivalry page" : "stays"}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const request = page.context().request;
      await signUp(request, "Alex QA", uniqueEmail("alex"));
      const start = await post(request, "/api/rivalries", { rival: "Blair" });
      const id = new URL(start.headers().location).pathname.split("/")[2];
      await page.goto(`/rivalries/${id}/score`);
      if (redirected) await expect(page).toHaveURL(new RegExp(`/rivalries/${id}$`));
      else {
        await page.waitForTimeout(500);
        await expect(page).toHaveURL(new RegExp(`/rivalries/${id}/score$`));
      }
    });
  }

  test("m1 widening the window on the score page goes to the rivalry page", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const request = page.context().request;
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const start = await post(request, "/api/rivalries", { rival: "Blair" });
    const id = new URL(start.headers().location).pathname.split("/")[2];
    await page.goto(`/rivalries/${id}/score`);
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page).toHaveURL(new RegExp(`/rivalries/${id}$`), { timeout: 5000 });
  });
});
