import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRivalryActivity } from "@/lib/rivalry-changes";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** What changed in the rivalry (latest typed score or reset, and whether it was deleted), for the live refresh. 404 unless the player is one of the two. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id } = await params;
  const activity = await getRivalryActivity(db(), player.id, id);
  return activity ? json(200, { ...activity }) : json(404, { error: "not-found" });
}
