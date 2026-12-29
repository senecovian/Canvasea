import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("install scripts copy every runtime file in src", () => {
  const src = fileURLToPath(new URL("../../src", import.meta.url));
  const harness = ["components.manifest", "jar.mn", "moz.build"];
  const missed = readdirSync(src, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && !e.parentPath.includes("test") && !harness.includes(e.name))
    .filter(e => !/\.(mjs|css|svg)$/.test(e.name) && e.name !== "canvasea.js");
  assert.deepEqual(missed.map(e => e.name), []);
});
