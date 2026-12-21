import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { logGame } from "@/lib/games";
import { isSameOrigin } from "@/lib/origin";

const MAX_BODY = 2000;

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Logs a game for the signed-in player. Answers JSON for the log sheet: 201 saved, 400 not valid, 401 signed out, 404 not theirs. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });

  const text = await request.text();
  let body: unknown;
  try {
    body = text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    body = null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return json(400, { error: "invalid" });
  const input = body as Record<string, unknown>;

  const { id } = await params;
  const result = await logGame(db(), player.id, id, {
    winner: input.winner,
    gameType: input.gameType,
    wonBy: input.wonBy,
    venueId: input.venueId,
    venueName: input.venueName,
    playedOn: input.playedOn,
  });
  if (!result.ok) return json(result.problem === "not-found" ? 404 : 400, { error: result.problem });
  return json(201, { ok: true, gameId: result.gameId });
}
