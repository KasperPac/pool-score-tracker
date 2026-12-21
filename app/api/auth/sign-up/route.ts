import { createPlayer } from "@/lib/accounts";
import { see, formText, setFormEcho, setSessionCookie } from "@/lib/auth-response";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { createSession } from "@/lib/session";
import { EMAIL_MAX, NAME_MAX, PASSWORD_MAX, safeNextPath, validateSignUp } from "@/lib/validate";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const name = formText(form, "name", NAME_MAX + 1);
  const email = formText(form, "email", EMAIL_MAX + 1);
  // One more than the longest allowed, so an over-long password is refused rather than quietly cut short.
  const password = formText(form, "password", PASSWORD_MAX + 1);

  const next = safeNextPath(formText(form, "next", 512));

  const problems: string[] = validateSignUp({ name, email, password });
  let playerId: string | null = null;
  if (problems.length === 0) {
    playerId = await createPlayer(db(), { name, email, password });
    if (!playerId) problems.push("email-taken");
  }
  if (!playerId) {
    const back = new URLSearchParams({ error: problems.join(",") });
    if (next) back.set("next", next);
    const response = see(request, `/sign-up?${back}`);
    setFormEcho(response, request, "/sign-up", { name, email });
    return response;
  }

  const session = await createSession(db(), playerId);
  const response = see(request, next ?? "/rivalries");
  setSessionCookie(response, request, session.token, session.expires);
  return response;
}
