import { Client } from "pg";
import { databaseUrl } from "../lib/config.ts";
import { migrate } from "./migrate.ts";

// Run by `npm run migrate` and by the Vercel build when RUN_MIGRATIONS=true.
const client = new Client({ connectionString: databaseUrl() });
await client.connect();
try {
  const applied = await migrate(client);
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
} finally {
  await client.end();
}
