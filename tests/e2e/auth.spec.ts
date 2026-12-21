import { expect, test } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

test.describe("auth", () => {
  test("1.1 sign up lands on an empty rivalry list", async ({ request }) => {
    const email = uniqueEmail("alex");
    const response = await signUp(request, "Alex QA", email);
    expect(response.status()).toBe(303);
    expect(response.headers().location).toMatch(/\/rivalries$/);

    const list = await request.get("/rivalries");
    expect(list.status()).toBe(200);
    const html = await list.text();
    expect(html).toContain("No rivalries yet");
    expect(html).toContain("Start one and invite a mate.");
    expect(html).toContain("Start a rivalry");

    // Never kept by the browser, so Back after signing out can't show it (check 1).
    expect(list.headers()["cache-control"]).toContain("no-store");

    const account = await (await request.get("/account")).text();
    expect(account).toContain("Alex QA");
    expect(account).toContain(email);
    expect(account).toContain("Sign out");
  });

  test("1.2 sign out clears the session", async ({ request }) => {
    const email = uniqueEmail("alex");
    await signUp(request, "Alex QA", email);
    expect((await request.get("/rivalries")).status()).toBe(200);

    const out = await post(request, "/api/auth/sign-out", {});
    expect(out.status()).toBe(303);
    expect(out.headers().location).toMatch(/\/sign-in$/);

    // The same browser asking again, as the Back button would, gets sign-in and no data.
    const back = await request.get("/rivalries", { maxRedirects: 0 });
    expect(back.status()).toBe(307);
    expect(back.headers().location).toContain("/sign-in");
    expect(await (await request.get("/rivalries")).text()).not.toContain(email);
  });

  test("a signed-out session token no longer works", async ({ playwright, baseURL }) => {
    const first = await playwright.request.newContext({ baseURL });
    await signUp(first, "Alex QA", uniqueEmail("alex"));
    const cookie = (await first.storageState()).cookies.find((c) => c.name === "pst_session");
    expect(cookie).toBeDefined();
    await post(first, "/api/auth/sign-out", {});

    const replay = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { cookie: `pst_session=${cookie!.value}` } });
    const response = await replay.get("/rivalries", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toContain("/sign-in");
    await first.dispose();
    await replay.dispose();
  });

  test("1.3 sign in shows own rivalries", async ({ playwright, baseURL }) => {
    const email = uniqueEmail("alex");
    const first = await playwright.request.newContext({ baseURL });
    await signUp(first, "Alex QA", email);
    await post(first, "/api/auth/sign-out", {});

    const again = await playwright.request.newContext({ baseURL });
    const response = await post(again, "/api/auth/sign-in", { email, password: "correct-horse" });
    expect(response.status()).toBe(303);
    expect(response.headers().location).toMatch(/\/rivalries$/);
    const html = await (await again.get("/rivalries")).text();
    expect(html).toContain("No rivalries yet");
    await first.dispose();
    await again.dispose();
  });

  test("1.4 bad sign-up and sign-in input is refused with a message", async ({ request }) => {
    const email = uniqueEmail("alex");
    const refused = async (path: string, form: Record<string, string>) => {
      const response = await post(request, path, form);
      expect(response.status()).toBe(303);
      const location = response.headers().location;
      expect(location).not.toMatch(/\/rivalries$/);
      return location;
    };
    const pageFor = async (location: string) => {
      const response = await request.get(location);
      expect(response.status()).toBe(200);
      return response.text();
    };

    expect(await pageFor(await refused("/api/auth/sign-up", { name: "Alex QA", email: "alex@", password: "correct-horse" }))).toContain("doesn’t look like an email");
    expect(await pageFor(await refused("/api/auth/sign-up", { name: "Alex QA", email, password: "" }))).toContain("Use at least 8 characters");
    expect(await pageFor(await refused("/api/auth/sign-up", { name: "Alex QA", email, password: "short" }))).toContain("Use at least 8 characters");
    expect(await pageFor(await refused("/api/auth/sign-up", { name: " ", email, password: "correct-horse" }))).toContain("Type your name");
    expect((await request.get("/rivalries", { maxRedirects: 0 })).status()).toBe(307);

    await signUp(request, "Alex QA", email);
    await post(request, "/api/auth/sign-out", {});
    expect(await pageFor(await refused("/api/auth/sign-up", { name: "Alex QA", email: email.toUpperCase(), password: "correct-horse" }))).toContain("already an account with this email");

    const wrongPassword = await pageFor(await refused("/api/auth/sign-in", { email, password: "wrong-password" }));
    const unknownEmail = await pageFor(await refused("/api/auth/sign-in", { email: uniqueEmail("nobody"), password: "correct-horse" }));
    expect(wrongPassword).toContain("That email and password don’t match");
    expect(unknownEmail).toContain("That email and password don’t match");
    expect(wrongPassword).not.toContain("wrong-password");
  });

  test("a form posted from another site is refused", async ({ request }) => {
    const response = await request.post("/api/auth/sign-up", {
      form: { name: "Alex QA", email: uniqueEmail("alex"), password: "correct-horse" },
      headers: { origin: "https://evil.example" },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(403);
  });

  test("sign in only returns to addresses inside the app", async ({ request }) => {
    const email = uniqueEmail("alex");
    await signUp(request, "Alex QA", email);
    await post(request, "/api/auth/sign-out", {});
    const response = await post(request, "/api/auth/sign-in", { email, password: "correct-horse", next: "//evil.example" });
    expect(response.headers().location).toMatch(/\/rivalries$/);
  });
});
