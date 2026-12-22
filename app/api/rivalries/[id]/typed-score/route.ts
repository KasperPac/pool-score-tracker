import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { readJsonObject } from "@/lib/json-body";
import { isSameOrigin } from "@/lib/origin";
import { getRivalry } from "@/lib/rivalries";
import { setTypedScore } from "@/lib/rivalry-changes";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Types the score of one game type. 201 saved (with the event id for Undo), 400 not valid, 401 signed out, 404 not theirs. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const input = await readJsonObject(request);
  const { id } = await params;
  if (!input) {
    // A stranger gets "not found" however the request looks.
    return (await getRivalry(db(), player.id, id)) ? json(400, { error: "invalid" }) : json(404, { error: "not-found" });
  }
  const result = await setTypedScore(db(), player.id, id, { gameType: input.gameType, you: input.you, rival: input.rival, saveKey: input.saveKey });
  if (!result.ok) return json(result.problem === "not-found" ? 404 : 400, { error: result.problem });
  return json(201, { ok: true, eventId: result.eventId });
}
