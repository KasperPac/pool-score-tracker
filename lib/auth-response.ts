import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_DAYS } from "./session";

/** A redirect after a form post: 303 makes the browser load the next page with GET. */
export function see(request: Request, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

function isHttps(request: Request): boolean {
  return new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}

export function setSessionCookie(response: NextResponse, request: Request, token: string, expires: Date): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps(request),
    path: "/",
    expires,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(response: NextResponse, request: Request): void {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: isHttps(request), path: "/", maxAge: 0 });
}

export function formText(form: FormData, key: string, max: number): string {
  const value = form.get(key);
  return typeof value === "string" ? value.slice(0, max) : "";
}
