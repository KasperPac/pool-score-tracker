import { clearSessionCookie, see } from "@/lib/auth-response";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/origin";
import { endSession, SESSION_COOKIE } from "@/lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const token = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  await endSession(db(), token);
  const response = see(request, "/sign-in");
  clearSessionCookie(response, request);
  return response;
}
