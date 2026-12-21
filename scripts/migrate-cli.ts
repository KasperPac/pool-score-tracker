import { Client } from "pg";
import { databaseUrl } from "../lib/config.ts";
import { migrate } from "./migrate.ts";

// Run by `npm run migrate` and by the Vercel build when RUN_MIGRATIONS=true.
// With --if-configured (the build), a missing database setting skips the step with a notice instead of failing the deploy.
if (process.argv.includes("--if-configured") && !process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
  console.log("Migrations skipped: no DATABASE_URL (or POSTGRES_URL) is set for this environment.");
  process.exit(0);
}
const client = new Client({ connectionString: databaseUrl() });
await client.connect();
try {
  const applied = await migrate(client);
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
} finally {
  await client.end();
}
