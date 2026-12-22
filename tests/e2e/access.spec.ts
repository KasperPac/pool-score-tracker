import { expect, test } from "@playwright/test";
import { createRivalry, signUp, uniqueEmail } from "./helpers";

const SECRETS = ["Alex QA", "Blair QA", "The Royal", "Kings Cue"];

test.describe("access", () => {
  test("13.1 signed-out visitors are sent to sign in", async ({ request, playwright, baseURL }) => {
    const alexEmail = uniqueEmail("alex");
    await signUp(request, "Alex QA", alexEmail);
    const rivalry = await createRivalry(alexEmail, "Blair QA", "The Royal");

    // A new browser with no session, as check 13 says.
    for (const path of [`/rivalries/${rivalry}`, `/rivalries/${rivalry}/score`, `/rivalries/${rivalry}/games/1`, "/rivalries", "/account"]) {
      const visitor = await playwright.request.newContext({ baseURL });
      const redirect = await visitor.get(path, { maxRedirects: 0 });
      expect(redirect.status(), path).toBe(307);
      expect(redirect.headers().location, path).toContain("/sign-in?next=");

      const page = await visitor.get(path);
      expect(page.status(), path).toBe(200);
      const html = await page.text();
      if (path.startsWith("/rivalries/")) expect(html, path).toContain("Sign in to see this rivalry.");
      // The address the visitor typed comes back in the sign-in form; nothing of the rivalry itself does.
      for (const secret of SECRETS) expect(html, `${path} leaks ${secret}`).not.toContain(secret);
      await visitor.dispose();
    }
  });

  test("12.1 19.15 a non-member gets no access and no data", async ({ request, playwright, baseURL }) => {
    const alexEmail = uniqueEmail("alex");
    await signUp(request, "Alex QA", alexEmail);
    const rivalry = await createRivalry(alexEmail, "Blair QA", "The Royal");

    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));

    const page = await casey.get(`/rivalries/${rivalry}`);
    const html = await page.text();
    expect(html).toContain("You don’t have access to this rivalry");
    for (const secret of SECRETS) expect(html).not.toContain(secret);

    // The same page for a rivalry that doesn't exist, so a visitor can't tell which ids are real.
    const missing = await (await casey.get("/rivalries/00000000-0000-4000-8000-000000000000")).text();
    expect(missing).toContain("You don’t have access to this rivalry");
    const notAnId = await (await casey.get("/rivalries/not-an-id")).text();
    expect(notAnId).toContain("You don’t have access to this rivalry");

    const list = await (await casey.get("/rivalries")).text();
    expect(list).toContain("No rivalries yet");
    for (const secret of SECRETS) expect(list).not.toContain(secret);

    // A member does get in.
    const member = await (await request.get(`/rivalries/${rivalry}`)).text();
    expect(member).not.toContain("You don’t have access");
    expect((await (await request.get("/rivalries")).text())).toContain("You v Blair QA");
    await casey.dispose();
  });

  test("20.14 a non-member can't add, fill in or delete a one-tap game", async ({ request, playwright, baseURL }) => {
    const alexEmail = uniqueEmail("alex");
    await signUp(request, "Alex QA", alexEmail);
    const rivalry = await createRivalry(alexEmail, "Blair QA", "The Royal");
    const today = new Date().toISOString().slice(0, 10);
    const logged = await request.post(`/api/rivalries/${rivalry}/games`, { data: { winner: "me", gameType: "8-ball", playedOn: today } });
    expect(logged.status()).toBe(201);
    const gameId = ((await logged.json()) as { gameId: string }).gameId;

    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));
    expect((await casey.post(`/api/rivalries/${rivalry}/games`, { data: { winner: "me", gameType: "8-ball", playedOn: today } })).status()).toBe(404);
    const fill = await casey.patch(`/api/rivalries/${rivalry}/games/${gameId}`, { data: { winner: "rival", gameType: "8-ball", venueName: "Kings Cue", playedOn: today, fill: true } });
    expect(fill.status()).toBe(404);
    expect((await casey.delete(`/api/rivalries/${rivalry}/games/${gameId}`)).status()).toBe(404);
    const html = await (await request.get(`/rivalries/${rivalry}`)).text();
    expect(html).toContain("You lead by 1 after 1 game");
    expect(html).not.toContain("Kings Cue");
    await casey.dispose();
  });
});
