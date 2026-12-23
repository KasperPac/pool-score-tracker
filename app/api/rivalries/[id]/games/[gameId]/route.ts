import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteGame, editGame } from "@/lib/games";
import { readJsonObject } from "@/lib/json-body";
import { isSameOrigin } from "@/lib/origin";

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Edits a game for the signed-in player. Answers JSON for the edit sheet: 200 saved, 400 not valid, 401 signed out, 404 not theirs or gone. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; gameId: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });

  const input = await readJsonObject(request);
  if (!input) return json(400, { error: "invalid" });

  const { id, gameId } = await params;
  const result = await editGame(db(), player.id, id, gameId, {
    winner: input.winner,
    gameType: input.gameType,
    wonBy: input.wonBy,
    venueId: input.venueId,
    venueName: input.venueName,
    playedOn: input.playedOn,
    fill: input.fill,
    brokeBy: input.brokeBy,
    breakAndDish: input.breakAndDish,
    note: input.note,
  });
  if (!result.ok) return json(result.problem === "not-found" ? 404 : 400, { error: result.problem });
  return json(200, { ok: true, gameId: result.gameId });
}

/** Deletes a game for the signed-in player (Undo is a POST to ./undo). 200 deleted, 401 signed out, 404 not theirs or already gone. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; gameId: string }> }) {
  if (!isSameOrigin(request)) return json(403, { error: "forbidden" });
  const player = await currentPlayer();
  if (!player) return json(401, { error: "signed-out" });
  const { id, gameId } = await params;
  const result = await deleteGame(db(), player.id, id, gameId);
  return result.ok ? json(200, { ok: true }) : json(404, { error: result.problem });
}
