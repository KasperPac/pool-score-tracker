import { expect, test, type APIRequestContext } from "@playwright/test";
import { post, signUp, uniqueEmail } from "./helpers";

/** Starts a rivalry the way the form does and returns its id and invite path. */
async function start(request: APIRequestContext, rival: string) {
  const response = await post(request, "/api/rivalries", { rival });
  expect(response.status()).toBe(303);
  const location = new URL(response.headers().location);
  const id = location.pathname.split("/")[2];
  const page = await (await request.get(`${location.pathname}${location.search}`)).text();
  const link = page.match(/data-testid="invite-link"[^>]*>([^<]+)</)?.[1] ?? "";
  return { id, location, page, path: link ? new URL(link).pathname : "" };
}

test.describe("rivalry", () => {
  test("2.1 19.6 create asks the rival's name and gives an invite link", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));

    for (const empty of ["", "   "]) {
      const refused = await post(request, "/api/rivalries", { rival: empty });
      expect(refused.headers().location).toContain("/rivalries/new?error=rival-missing");
      const page = await (await request.get(refused.headers().location)).text();
      expect(page).toContain("Type your rival’s name, so the score can say who you’re playing.");
    }

    const { page, path, location } = await start(request, "Blair");
    expect(location.pathname).toMatch(/^\/rivalries\/[0-9a-f-]{36}\/invite$/);
    expect(page).toContain("Invite Blair");
    expect(page).toContain("Copy invite link");
    expect(path).toMatch(/^\/join\/[\w-]{16,}$/);
    expect(await (await request.get("/rivalries")).text()).toContain("You v Blair");
  });
});

test.describe("invite", () => {
  test("2.2 2.3 new player signs up from the link, accepts and sees the rivalry", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id, path } = await start(request, "Blair");

    const blair = await playwright.request.newContext({ baseURL });
    const landing = await (await blair.get(path)).text();
    expect(landing).toContain("Alex QA wants to keep score with you");
    expect(landing).toContain(`/sign-up?next=${encodeURIComponent(path)}`);
    expect(landing).not.toContain("Blair");

    // Signing up from the link comes back to the link, where the rival accepts.
    const signedUp = await post(blair, "/api/auth/sign-up", { name: "Blair QA", email: uniqueEmail("blair"), password: "correct-horse", next: path });
    expect(signedUp.headers().location).toContain(path);
    const accept = await post(blair, `/api${path}`, {});
    expect(accept.headers().location).toContain(`/rivalries/${id}`);

    // Both see the rivalry with the other's account name; the typed "Blair" is gone from A's list.
    expect(await (await blair.get("/rivalries")).text()).toContain("You v Alex QA");
    const alexList = await (await request.get("/rivalries")).text();
    expect(alexList).toContain("You v Blair QA");
    expect(alexList).not.toContain("You v Blair<");
    expect(await (await request.get(`/rivalries/${id}`)).text()).not.toContain("hasn’t joined yet");
    await blair.dispose();
  });

  test("2.5 a used link can't add a third player", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id, path } = await start(request, "Blair");

    const blair = await playwright.request.newContext({ baseURL });
    await signUp(blair, "Blair QA", uniqueEmail("blair"));
    await post(blair, `/api${path}`, {});

    const casey = await playwright.request.newContext({ baseURL });
    await signUp(casey, "Casey QA", uniqueEmail("casey"));
    const used = await (await casey.get(path)).text();
    expect(used).toContain("This invite has already been used");
    expect(used).toContain("Ask your mate to send a new one");
    for (const secret of ["Alex QA", "Blair QA", "Blair"]) expect(used).not.toContain(secret);

    const attempt = await post(casey, `/api${path}`, {});
    expect(attempt.headers().location).toContain(path);
    expect(await (await casey.get("/rivalries")).text()).toContain("No rivalries yet");
    expect(await (await casey.get(`/rivalries/${id}`)).text()).toContain("You don’t have access to this rivalry");

    // A made-up link is a plain "not found", not a server error.
    const made = await casey.get("/join/this-link-never-existed");
    expect(made.status()).toBe(200);
    expect(await made.text()).toContain("We can’t find that invite");
    await blair.dispose();
    await casey.dispose();
  });

  test("the starter opening their own link doesn't become their own rival", async ({ request }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const { id, path } = await start(request, "Blair");
    const own = await request.get(path, { maxRedirects: 0 });
    expect(own.headers().location).toContain(`/rivalries/${id}`);
    const attempt = await post(request, `/api${path}`, {});
    expect(attempt.headers().location).toContain(path);
    expect(await (await request.get(`/rivalries/${id}`)).text()).toContain("hasn’t joined yet");
  });
});

test.describe("separation", () => {
  test("11.3 a player in one rivalry can't open the other", async ({ request, playwright, baseURL }) => {
    await signUp(request, "Alex QA", uniqueEmail("alex"));
    const one = await start(request, "Blair");
    const two = await start(request, "Dana");

    const blair = await playwright.request.newContext({ baseURL });
    await signUp(blair, "Blair QA", uniqueEmail("blair"));
    await post(blair, `/api${one.path}`, {});
    const dana = await playwright.request.newContext({ baseURL });
    await signUp(dana, "Dana QA", uniqueEmail("dana"));
    await post(dana, `/api${two.path}`, {});

    const alexList = await (await request.get("/rivalries")).text();
    expect(alexList).toContain("You v Blair QA");
    expect(alexList).toContain("You v Dana QA");
    const blairList = await (await blair.get("/rivalries")).text();
    expect(blairList).toContain("You v Alex QA");
    expect((blairList.match(/<b>You v /g) ?? []).length).toBe(1);

    const cross = await (await blair.get(`/rivalries/${two.id}`)).text();
    expect(cross).toContain("You don’t have access to this rivalry");
    expect(cross).not.toContain("Dana");
    expect(await (await dana.get(`/rivalries/${one.id}`)).text()).toContain("You don’t have access to this rivalry");
    await blair.dispose();
    await dana.dispose();
  });
});
