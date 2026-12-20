import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(join(root, dir))) {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) sourceFiles(path, found);
    else found.push(path);
  }
  return found;
}

describe("design tokens (rules T1 and T2)", () => {
  it("is the attached file byte for byte (KAS-1550, attachment b4db03a7)", () => {
    const hash = createHash("sha256").update(readFileSync(join(root, "app/poolscore-tokens.css"))).digest("hex");
    expect(hash).toBe("05d4ebb30b4d260a9181b43442b2885721ed351f300372df631d5d1d76e2f25c");
  });

  it("is imported once, at the app root", () => {
    const importers = [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib")]
      .filter((path) => /\.(tsx?|css)$/.test(path))
      .filter((path) => /poolscore-tokens/.test(read(path)) && !path.endsWith("poolscore-tokens.css"));
    expect(importers).toEqual([join("app", "layout.tsx")]);
  });

  it("sets the browser's theme colour to the tokens' own ground colour", () => {
    const ground = /--color-bg:\s*(#[0-9a-fA-F]{6})/.exec(read("app/poolscore-tokens.css"))?.[1];
    expect(read("app/layout.tsx")).toContain(`themeColor: "${ground}"`);
  });

  it("has no colour, pixel size or one-off spacing outside the tokens file (the breakpoint and a full-height page are the allowed literals)", () => {
    const files = [...sourceFiles("app"), ...sourceFiles("components")].filter(
      (path) => /\.(tsx?|css)$/.test(path) && !path.endsWith("poolscore-tokens.css"),
    );
    expect(files.length).toBeGreaterThan(5);
    const found: string[] = [];
    for (const path of files) {
      const text = read(path).replace(/themeColor: "#[0-9a-fA-F]{6}"/, "").replaceAll("62.5rem", "").replaceAll("100vh", "");
      const rawValues = text.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\d+(\.\d+)?(px|rem|em|vh|vw)\b/g);
      if (rawValues) found.push(`${relative(root, join(root, path))}: ${[...new Set(rawValues)].join(" ")}`);
    }
    expect(found).toEqual([]);
  });

  it("loads the two families the tokens name, from files in the repository", () => {
    const css = read("app/fonts.css");
    expect(css).toContain('font-family: "Barlow";');
    expect(css).toContain('font-family: "Barlow Condensed";');
    expect(css).not.toMatch(/https?:/);
  });
});

describe("no ads, trackers or third-party scripts (check 15)", () => {
  const banned = /adsbygoogle|googlesyndication|doubleclick|googletagmanager|google-analytics|gtag\(|amazon-adsystem|carbonads|facebook\.net|plausible|posthog|mixpanel|segment\.com|hotjar|@vercel\/analytics|@vercel\/speed-insights|next\/script/i;

  it("has none in the source", () => {
    const files = [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib"), "proxy.ts", "next.config.ts", "package.json"].filter((path) =>
      /\.(tsx?|css|json)$/.test(path),
    );
    expect(files.filter((path) => banned.test(read(path)))).toEqual([]);
  });

  it("loads nothing from another address", () => {
    const files = [...sourceFiles("app"), ...sourceFiles("components")].filter((path) => /\.(tsx?|css)$/.test(path));
    const outside = files.filter((path) => /(src|href)=["']https?:|url\(["']?https?:|@import\s+["']?https?:/.test(read(path)));
    expect(outside).toEqual([]);
  });
});
