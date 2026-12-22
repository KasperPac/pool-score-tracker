import { see, formText } from "@/lib/auth-response";
import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { NAME_MAX } from "@/lib/validate";
import { startRivalry } from "@/lib/rivalries";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const player = await currentPlayer();
  if (!player) return see(request, `/sign-in?next=${encodeURIComponent("/rivalries/new")}`);

  const form = await request.formData();
  const rival = formText(form, "rival", NAME_MAX + 1);
  const started = await startRivalry(db(), player.id, rival);
  if (!started) return see(request, `/rivalries/new?${new URLSearchParams({ error: "rival-missing", rival })}`);
  return see(request, `/rivalries/${started.rivalryId}/invite?${new URLSearchParams({ t: started.token })}`);
}
