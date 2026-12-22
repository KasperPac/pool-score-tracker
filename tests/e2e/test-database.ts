import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type { Db } from "../../lib/db.ts";
import { migrate } from "../../scripts/migrate.ts";

// A throwaway Postgres for the browser-free end-to-end tests: PGlite behind a TCP port, so the app
// connects with its normal driver. Started by playwright.config.ts. Never a real database.
const port = Number(process.env.E2E_DB_PORT ?? 54329);

const pglite = await PGlite.create();
await migrate({
  async query<Row>(text: string) {
    const results = await pglite.exec(text);
    return { rows: (results.at(-1)?.rows ?? []) as Row[] };
  },
} as Db);
const server = new PGLiteSocketServer({ db: pglite, port, host: "127.0.0.1", maxConnections: 5 });
await server.start();
console.log(`Test database listening on ${port}`);

async function stop() {
  await server.stop();
  await pglite.close();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
