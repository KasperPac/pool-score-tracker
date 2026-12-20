import { Pool } from "pg";
import { databasePoolMax, databaseUrl } from "./config";

/** The only thing the data modules need from a database; tests pass an in-process one. */
export interface Db {
  query<Row = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: Row[] }>;
}

const globalForPool = globalThis as unknown as { poolScorePool?: Pool };

export function db(): Db {
  if (!globalForPool.poolScorePool) {
    globalForPool.poolScorePool = new Pool({ connectionString: databaseUrl(), max: databasePoolMax() });
  }
  return globalForPool.poolScorePool as unknown as Db;
}
