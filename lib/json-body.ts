const MAX_BODY = 2000;

/** The request's body as a JSON object; null when it is too long, not JSON, or not an object. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  let body: unknown;
  try {
    body = text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    return null;
  }
  return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}
