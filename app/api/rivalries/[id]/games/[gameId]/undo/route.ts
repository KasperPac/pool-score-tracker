import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { undoDeleteGame } from "@/lib/games";
import { isSameOrigin } from "@/lib/origin";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Brings back a game the signed-in player just deleted. 200 restored, 401 signed out, 404 not theirs or not deleted. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string; gameId: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id, gameId } = await params;
  const result = await undoDeleteGame(db(), player.id, id, gameId);
  return result.ok ? json(200, { ok: true }) : json(404, { error: result.problem });
}
