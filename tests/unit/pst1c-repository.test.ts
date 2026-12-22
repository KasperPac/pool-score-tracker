import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PST-1c's checks on the repository itself (test script steps 21.24, 21.25 (a) and 21.26).

const root = join(import.meta.dirname, "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

function files(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(join(root, dir))) {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) files(path, found);
    else found.push(path);
  }
  return found;
}

describe("PST-1c repository checks", () => {
  it("21.24 tokens › the new controls use tokens only, no raw colour or size", () => {
    const css = read("app/screens.css");
    const added = css.slice(css.indexOf("/* PST-1c additions"));
    expect(added.length).toBeGreaterThan(500);
    const sources = [added, read("components/rivalry-actions.tsx"), read("components/rivalry-watch.tsx"), read("lib/rivalry-requests.ts")];
    for (const source of sources) expect(source.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\d+(\.\d+)?(px|rem|em|vh|vw)\b/g)).toBeNull();
    expect(added).toContain("var(--");
  });

  it("21.25 deploy › migration 0004 only adds, and the earlier migrations are untouched", () => {
    const sql = read("db/migrations/0004_revise_reset_delete.sql").replace(/--.*$/gm, "");
    expect(sql).not.toMatch(/\b(drop|truncate|delete\s+from|rename|set\s+not\s+null)\b/i);
    // Every ALTER on an existing table adds a column or a constraint; nothing rewrites rows.
    expect(sql).not.toMatch(/^\s*update\b/im);
    for (const statement of sql.match(/alter table [^;]*;/gi) ?? []) expect(statement).toMatch(/add (column|constraint)/i);
    expect(files("db/migrations")).toEqual(expect.arrayContaining(["db/migrations/0001_foundation.sql", "db/migrations/0002_save_key.sql", "db/migrations/0003_optional_details.sql", "db/migrations/0004_revise_reset_delete.sql"]));
  });

  it("21.26 repository › the script is in the repository and each automated step has a test named with its number", () => {
    const script = read("docs/test-scripts/PST-1.md");
    expect(script).toContain("## PST-1c: type the score, reset and delete a rivalry");
    const section = script.slice(script.indexOf("### Steps", script.indexOf("## PST-1c")));
    const steps = [...section.matchAll(/^\*\*(21\.\d+)\*\*(.*)$/gm)].filter((match) => /`automated`/.test(match[2])).map((match) => match[1]);
    expect(steps.length).toBeGreaterThanOrEqual(22);
    const tests = files("tests")
      .filter((path) => /\.(ts|tsx)$/.test(path))
      .map(read)
      .join("\n");
    const missing = steps.filter((step) => !new RegExp(`(it|test)\\(\\s*["'\`]${step.replace(".", "\\.")} `).test(tests));
    expect(missing).toEqual([]);
  });
});
