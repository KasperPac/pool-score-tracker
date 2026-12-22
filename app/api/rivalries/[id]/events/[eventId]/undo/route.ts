import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { undoRivalryChange } from "@/lib/rivalry-changes";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Undoes a typed score, reset or delete the signed-in player just made. 200 restored, 401 signed out, 404 not theirs, already undone or no longer the latest change. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string; eventId: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id, eventId } = await params;
  const result = await undoRivalryChange(db(), player.id, id, eventId);
  return result.ok ? json(200, { ok: true }) : json(404, { error: result.problem });
}
