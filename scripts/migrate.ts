import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Db } from "../lib/db.ts";

export const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");

/**
 * Applies every migration file that has not run yet, in file-name order, each in one transaction.
 * Safe to run on every deploy: applied files are recorded in schema_migrations and skipped.
 */
export async function migrate(db: Db, dir: string = migrationsDir): Promise<string[]> {
  await db.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name));
  const applied: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    const sql = readFileSync(join(dir, file), "utf8");
    await db.query(`begin;\n${sql}\ninsert into schema_migrations (name) values ('${file}');\ncommit;`);
    applied.push(file);
  }
  return applied;
}
