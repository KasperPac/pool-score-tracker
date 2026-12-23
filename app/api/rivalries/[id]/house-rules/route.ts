import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getHouseRules, saveHouseRules } from "@/lib/house-rules";
import { readJsonObject } from "@/lib/json-body";
import { isSameOrigin } from "@/lib/origin";
import { getRivalry } from "@/lib/rivalries";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** The rivalry's house rules. 200, 401 signed out, 404 unless the player is one of the two. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id } = await params;
  const rules = await getHouseRules(db(), player.id, id);
  return rules ? json(200, { rules }) : json(404, { error: "not-found" });
}

/** Saves house rules (anything left out stays). 200 saved, 400 not valid (nothing changed), 401 signed out, 404 not theirs. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const input = await readJsonObject(request);
  const { id } = await params;
  if (!input) {
    // A stranger gets "not found" however the request looks.
    return (await getRivalry(db(), player.id, id)) ? json(400, { error: "invalid" }) : json(404, { error: "not-found" });
  }
  const result = await saveHouseRules(db(), player.id, id, { foul: input.foul, blackOnBreak: input.blackOnBreak, roundsRule: input.roundsRule, ownRules: input.ownRules });
  if (!result.ok) return json(result.problem === "not-found" ? 404 : 400, { error: result.problem });
  return json(200, { ok: true, rules: result.rules });
}
