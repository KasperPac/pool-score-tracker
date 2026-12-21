import { checkCredentials } from "@/lib/accounts";
import { see, formText, setFormEcho, setSessionCookie } from "@/lib/auth-response";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { createSession } from "@/lib/session";
import { EMAIL_MAX, PASSWORD_MAX, normaliseEmail, safeNextPath } from "@/lib/validate";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const email = formText(form, "email", EMAIL_MAX + 1);
  const password = formText(form, "password", PASSWORD_MAX + 1);
  const next = safeNextPath(formText(form, "next", 512));

  const playerId = password.length > PASSWORD_MAX ? null : await checkCredentials(db(), normaliseEmail(email), password);
  if (!playerId) {
    const back = new URLSearchParams({ error: "mismatch" });
    if (next) back.set("next", next);
    const response = see(request, `/sign-in?${back}`);
    setFormEcho(response, request, "/sign-in", { email });
    return response;
  }

  const session = await createSession(db(), playerId);
  const response = see(request, next ?? "/rivalries");
  setSessionCookie(response, request, session.token, session.expires);
  return response;
}
