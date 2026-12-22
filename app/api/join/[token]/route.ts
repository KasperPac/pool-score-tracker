import { currentPlayer } from "@/lib/auth";
import { see } from "@/lib/auth-response";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { joinByInvite } from "@/lib/rivalries";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const { token } = await params;
  const player = await currentPlayer();
  if (!player) return see(request, `/sign-in?next=${encodeURIComponent(`/join/${token}`)}`);

  const rivalryId = await joinByInvite(db(), player.id, token);
  // Nothing changed (used, made-up, or your own link): the join page says which, without the rivalry's details.
  return see(request, rivalryId ? `/rivalries/${rivalryId}` : `/join/${token}`);
}
