import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../lib/db.ts";
import { cleanRivalName, getRivalry, isLiveInviteOf, issueInvite, joinByInvite, listRivalries, lookupInvite, scoreLine, startRivalry } from "../../lib/rivalries.ts";
import { logGame } from "../../lib/games.ts";
import { addPlayer } from "../helpers/pglite.ts";

let db: Db;
beforeAll(async () => {
  const { testDb } = await import("../helpers/pglite.ts");
  ({ db } = await testDb());
});

describe("the rival's name", () => {
  it("is trimmed, tidied, and refused when empty, spaces-only or too long", () => {
    expect(cleanRivalName("  Blair   Smith ")).toBe("Blair Smith");
    expect(cleanRivalName("")).toBeNull();
    expect(cleanRivalName("   ")).toBeNull();
    expect(cleanRivalName("x".repeat(60))).not.toBeNull();
    expect(cleanRivalName("x".repeat(61))).toBeNull();
  });
});

describe("starting a rivalry (check 2)", () => {
  it("lists it for the starter under the typed name, with an invite, and refuses an empty name", async () => {
    const alex = await addPlayer(db, "Alex");
    expect(await startRivalry(db, alex, "   ")).toBeNull();
    const started = await startRivalry(db, alex, "Blair");
    expect(started).not.toBeNull();
    expect(await listRivalries(db, alex)).toMatchObject([{ id: started!.rivalryId, rivalName: "Blair", rivalJoined: false, viewerSeat: 1 }]);
    expect((await lookupInvite(db, null, started!.token)).state).toBe("open");
  });
});

describe("joining by invite (checks 2 and 11, open point O6)", () => {
  it("adds the second player, shows each the other's account name, and the link is then used", async () => {
    const alex = await addPlayer(db, "Alex J");
    const blair = await addPlayer(db, "Blair QA");
    const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;

    expect(await joinByInvite(db, blair, token)).toBe(rivalryId);
    expect(await getRivalry(db, alex, rivalryId)).toMatchObject({ rivalName: "Blair QA", rivalJoined: true, viewerSeat: 1 });
    expect(await getRivalry(db, blair, rivalryId)).toMatchObject({ rivalName: "Alex J", rivalJoined: true, viewerSeat: 2 });
    expect(await lookupInvite(db, blair, token)).toMatchObject({ state: "used", usedByViewer: true });
  });

  it("does not add a third player with a used link", async () => {
    const alex = await addPlayer(db, "Alex K");
    const blair = await addPlayer(db, "Blair K");
    const casey = await addPlayer(db, "Casey K");
    const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;
    await joinByInvite(db, blair, token);

    expect(await joinByInvite(db, casey, token)).toBeNull();
    expect(await lookupInvite(db, casey, token)).toEqual({ state: "used", rivalryId, usedByViewer: false });
    expect(await getRivalry(db, casey, rivalryId)).toBeNull();
    expect(await listRivalries(db, casey)).toEqual([]);
    expect(await getRivalry(db, blair, rivalryId)).toMatchObject({ viewerSeat: 2 });
  });

  it("lets only one of two people opening the same link at once in", async () => {
    const alex = await addPlayer(db, "Alex R");
    const blair = await addPlayer(db, "Blair R");
    const casey = await addPlayer(db, "Casey R");
    const { token } = (await startRivalry(db, alex, "Blair"))!;
    const results = await Promise.all([joinByInvite(db, blair, token), joinByInvite(db, casey, token)]);
    expect(results.filter((r) => r !== null)).toHaveLength(1);
  });

  it("doesn't let the starter become their own rival, and treats a made-up link as unknown", async () => {
    const alex = await addPlayer(db, "Alex S");
    const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;
    expect(await joinByInvite(db, alex, token)).toBeNull();
    expect(await getRivalry(db, alex, rivalryId)).toMatchObject({ rivalJoined: false });
    expect(await joinByInvite(db, alex, "not-a-real-token-at-all")).toBeNull();
    expect(await lookupInvite(db, alex, "short")).toEqual({ state: "unknown" });
    expect(await lookupInvite(db, alex, "not-a-real-token-at-all")).toEqual({ state: "unknown" });
  });

  it("names only the inviter on an unused link", async () => {
    const alex = await addPlayer(db, "Alex N");
    const { token } = (await startRivalry(db, alex, "Blair"))!;
    expect(await lookupInvite(db, null, token)).toMatchObject({ state: "open", inviterName: "Alex N", inviterId: alex });
  });
});

describe("several rivalries (check 11) and re-issuing a link", () => {
  it("11.1 keeps a player's rivalries separate, each listed once", async () => {
    const alex = await addPlayer(db, "Alex M");
    const blair = await addPlayer(db, "Blair M");
    const dana = await addPlayer(db, "Dana M");
    const one = (await startRivalry(db, alex, "Blair"))!;
    const two = (await startRivalry(db, alex, "Dana"))!;
    await joinByInvite(db, blair, one.token);
    await joinByInvite(db, dana, two.token);

    expect((await listRivalries(db, alex)).map((r) => [r.id, r.rivalName]).sort()).toEqual(
      [[one.rivalryId, "Blair M"], [two.rivalryId, "Dana M"]].sort(),
    );
    expect((await listRivalries(db, blair)).map((r) => r.id)).toEqual([one.rivalryId]);
    expect((await listRivalries(db, dana)).map((r) => r.id)).toEqual([two.rivalryId]);
    expect(await getRivalry(db, blair, two.rivalryId)).toBeNull();
    expect(await getRivalry(db, dana, one.rivalryId)).toBeNull();
  });

  it("issues a new link only to the starter of a rivalry whose rival hasn't joined, and keeps the old one working", async () => {
    const alex = await addPlayer(db, "Alex I");
    const blair = await addPlayer(db, "Blair I");
    const { rivalryId, token } = (await startRivalry(db, alex, "Blair"))!;
    expect(await issueInvite(db, blair, rivalryId)).toBeNull();

    const fresh = await issueInvite(db, alex, rivalryId);
    expect(fresh).not.toBeNull();
    expect(await isLiveInviteOf(db, alex, rivalryId, fresh!)).toBe(true);
    expect(await isLiveInviteOf(db, alex, rivalryId, token)).toBe(true);
    expect((await lookupInvite(db, null, token)).state).toBe("open");
    expect(await isLiveInviteOf(db, blair, rivalryId, fresh!)).toBe(false);

    await joinByInvite(db, blair, fresh!);
    expect(await issueInvite(db, alex, rivalryId)).toBeNull();
    // The link sent first is now used, not "unknown", and can't add anyone.
    expect(await lookupInvite(db, null, token)).toMatchObject({ state: "used" });
    expect(await joinByInvite(db, await addPlayer(db, "Casey I"), token)).toBeNull();
  });

  it("lets the rival join by the first link after the starter reopened Invite (F1)", async () => {
    const alex = await addPlayer(db, "Alex Reopen");
    const blair = await addPlayer(db, "Blair Reopen");
    const { rivalryId, token: first } = (await startRivalry(db, alex, "Blair"))!;
    await issueInvite(db, alex, rivalryId);
    expect((await lookupInvite(db, null, first)).state).toBe("open");
    expect(await joinByInvite(db, blair, first)).toBe(rivalryId);
  });
});

describe("the score line on Your rivalries (step 2.3, interface check I6, design review M1)", () => {
  it("2.3 shows the viewer's count first, the 9-ball part only with 9-ball games, and nothing with no games", async () => {
    const b = await addPlayer(db, `Blair ${Math.random()}`);
    const eightOnly = (await startRivalry(db, a, "Eight"))!.rivalryId;
    const both = (await startRivalry(db, a, "Both"))!.rivalryId;
    const none = (await startRivalry(db, a, "None"))!.rivalryId;
    const play = async (id: string, winner: "me" | "rival", gameType: "8-ball" | "9-ball") =>
      logGame(db, a, id, { winner, gameType, wonBy: gameType === "8-ball" ? "clean_black" : "sank_nine", venueName: "The Royal", playedOn: "2026-12-21" }, new Date("2026-12-21T10:00:00Z"));
    for (const w of ["me", "me", "rival"] as const) await play(eightOnly, w, "8-ball");
    for (const w of ["me", "rival", "rival"] as const) await play(both, w, "9-ball");
    await play(both, "me", "8-ball");
    const lines = new Map((await listRivalries(db, a)).map((r) => [r.id, scoreLine(r)]));
    expect(lines.get(eightOnly)).toBe("2–1 in 8-ball");
    expect(lines.get(both)).toBe("1–0 in 8-ball · 1–2 in 9-ball");
    expect(lines.get(none)).toBeNull();
  });
});
