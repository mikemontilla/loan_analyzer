// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ENGINE_DIR = join(__dirname, "..");
const ALLOWED_PACKAGES = new Set(["decimal.js"]);
// Static ("from"), side-effect ("import 'x'"), dynamic ("import('x')") and require() imports
const IMPORT_SOURCE =
  /(?:\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)(["'])([^"']+)\1/gm;

function importSources(code: string): string[] {
  return [...code.matchAll(IMPORT_SOURCE)].map((match) => match[2]);
}

describe("importSources", () => {
  it("finds static, side-effect, dynamic and require imports in either quote style", () => {
    const code = [
      'import a from "static";',
      "import 'side-effect';",
      'export { b } from "./re-export";',
      "const c = await import('dynamic');",
      'const d = require("required");',
    ].join("\n");
    expect(importSources(code)).toEqual([
      "static",
      "side-effect",
      "./re-export",
      "dynamic",
      "required",
    ]);
  });
});

describe("calculation engine", () => {
  it("REQ-038/033: imports only its own modules and decimal.js, never the UI or the network", () => {
    const files = readdirSync(ENGINE_DIR).filter((file) => file.endsWith(".ts"));
    const foreign = files.flatMap((file) =>
      importSources(readFileSync(join(ENGINE_DIR, file), "utf8"))
        .filter((source) => !source.startsWith("./") && !ALLOWED_PACKAGES.has(source))
        .map((source) => `${file} → ${source}`),
    );
    expect(files.length).toBeGreaterThan(5);
    expect(foreign).toEqual([]);
    const code = files.map((file) => readFileSync(join(ENGINE_DIR, file), "utf8")).join("\n");
    expect(code).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|localStorage/);
  });
});
