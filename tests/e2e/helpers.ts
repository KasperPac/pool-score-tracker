import type { APIRequestContext } from "@playwright/test";
import { Client } from "pg";

const dbPort = Number(process.env.E2E_DB_PORT ?? 54329);

let counter = 0;
export function uniqueEmail(name: string): string {
  counter += 1;
  return `${name.toLowerCase()}.${Date.now()}.${counter}.pool-qa@example.test`;
}

/** Posts a form the way a browser does, without following the redirect, so the test sees where it goes. */
export function post(request: APIRequestContext, path: string, form: Record<string, string>) {
  return request.post(path, { form, maxRedirects: 0 });
}

export async function signUp(request: APIRequestContext, name: string, email: string, password = "correct-horse") {
  return post(request, "/api/auth/sign-up", { name, email, password });
}

/** Talks to the throwaway database directly, to set up what the app can't create yet (a rivalry). */
export async function withDatabase<T>(run: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: `postgres://postgres@127.0.0.1:${dbPort}/postgres` });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

export async function createRivalry(starterEmail: string, rivalName: string, venueName: string): Promise<string> {
  return withDatabase(async (client) => {
    const starter = (await client.query("select id from players where email = $1", [starterEmail.toLowerCase()])).rows[0].id;
    const rivalry = (await client.query("insert into rivalries (player_1_id, rival_name) values ($1, $2) returning id", [starter, rivalName])).rows[0].id;
    await client.query("insert into venues (rivalry_id, name) values ($1, $2)", [rivalry, venueName]);
    return rivalry;
  });
}
