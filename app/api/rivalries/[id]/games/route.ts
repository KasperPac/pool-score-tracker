import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { logGame } from "@/lib/games";
import { readJsonObject } from "@/lib/json-body";
import { isSameOrigin } from "@/lib/origin";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Logs a game for the signed-in player. Answers JSON for the log sheet: 201 saved, 400 not valid, 401 signed out, 404 not theirs. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });

  const input = await readJsonObject(request);
  if (!input) return json(400, { error: "invalid" });

  const { id } = await params;
  const result = await logGame(db(), player.id, id, {
    winner: input.winner,
    gameType: input.gameType,
    wonBy: input.wonBy,
    venueId: input.venueId,
    venueName: input.venueName,
    playedOn: input.playedOn,
    saveKey: input.saveKey,
    brokeBy: input.brokeBy,
    breakAndDish: input.breakAndDish,
    note: input.note,
  });
  if (!result.ok) return json(result.problem === "not-found" ? 404 : 400, { error: result.problem });
  return json(201, { ok: true, gameId: result.gameId, badges: result.badges });
}
