import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getStandings } from "@/lib/standings";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Nights, streaks, last 10, badges, break figures, the rounds tally and the house rules, worked out from the games. 404 unless the player is one of the two. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id } = await params;
  const standings = await getStandings(db(), player.id, id);
  return standings ? json(200, { ...standings }) : json(404, { error: "not-found" });
}
