/**
 * Every setting the app reads, in one place. Names are listed in the readme
 * ("Settings") for each environment. Values never live in the repository.
 */
export class ConfigError extends Error {}

/** Vercel's Postgres integration sets POSTGRES_URL; DATABASE_URL is the plain name. */
export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.DATABASE_URL || env.POSTGRES_URL;
  if (!url) {
    throw new ConfigError("No database is configured: set DATABASE_URL (or POSTGRES_URL).");
  }
  return url;
}

/** Most connections one server instance opens. Small, because every request may be its own instance. */
export function databasePoolMax(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.DATABASE_POOL_MAX);
  return Number.isInteger(value) && value > 0 ? value : 5;
}
