// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ENGINE_DIR = join(__dirname, "..");
const ALLOWED_PACKAGES = new Set(["decimal.js"]);
const IMPORT_SOURCE = /^\s*(?:import|export)\b[^;]*?\bfrom\s+"([^"]+)"/gm;

function importSources(file: string): string[] {
  const code = readFileSync(join(ENGINE_DIR, file), "utf8");
  return [...code.matchAll(IMPORT_SOURCE)].map((match) => match[1]);
}

describe("calculation engine", () => {
  it("REQ-038/033: imports only its own modules and decimal.js, never the UI or the network", () => {
    const files = readdirSync(ENGINE_DIR).filter((file) => file.endsWith(".ts"));
    const foreign = files.flatMap((file) =>
      importSources(file)
        .filter((source) => !source.startsWith("./") && !ALLOWED_PACKAGES.has(source))
        .map((source) => `${file} → ${source}`),
    );
    expect(files.length).toBeGreaterThan(5);
    expect(foreign).toEqual([]);
    const code = files.map((file) => readFileSync(join(ENGINE_DIR, file), "utf8")).join("\n");
    expect(code).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|localStorage/);
  });
});
