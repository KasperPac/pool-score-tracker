import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { playerForSession, SESSION_COOKIE, type Player } from "./session";

/** The signed-in player for this request, or null. */
export async function currentPlayer(): Promise<Player | null> {
  const jar = await cookies();
  return playerForSession(db(), jar.get(SESSION_COOKIE)?.value);
}

/** For pages that need a player: a signed-out visitor is sent to sign in and sees nothing else. */
export async function requirePlayer(returnTo: string): Promise<Player> {
  const player = await currentPlayer();
  if (!player) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return player;
}
