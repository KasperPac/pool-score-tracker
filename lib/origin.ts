/** A form post must come from this site. Browsers always send Origin on a POST; a missing Origin (not a browser) is let through. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** This site's own address, as the browser reached it, for links the app hands out (the invite link). */
export function siteOrigin(request: Pick<Headers, "get">): string {
  const host = request.get("x-forwarded-host") ?? request.get("host") ?? "localhost";
  const proto = request.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
