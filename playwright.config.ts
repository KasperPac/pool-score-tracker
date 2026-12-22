import { defineConfig } from "@playwright/test";

const appPort = Number(process.env.E2E_APP_PORT ?? 3100);
const dbPort = Number(process.env.E2E_DB_PORT ?? 54329);

// These tests talk to the built app over HTTP (no browser needed) and to a throwaway in-process
// Postgres. They never read DATABASE_URL, so they can't touch a real database.
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${appPort}` },
  webServer: [
    {
      command: "node tests/e2e/test-database.ts",
      port: dbPort,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run build && npx next start -p ${appPort}`,
      port: appPort,
      reuseExistingServer: false,
      timeout: 240_000,
      env: {
        DATABASE_URL: `postgres://postgres@127.0.0.1:${dbPort}/postgres`,
        DATABASE_POOL_MAX: "1",
        POSTGRES_URL: "",
      },
    },
  ],
});
