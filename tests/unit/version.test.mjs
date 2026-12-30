import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newer } from "../../src/core/version.mjs";

test("only a higher version counts as an update", () => {
  assert.ok(newer("0.3.1", "0.3.0\n"));
  assert.ok(newer("1.0", "0.9.9"));
  assert.ok(!newer("0.3.0", "0.3.0"));
  assert.ok(!newer("404: Not Found", "0.3.0"));
});

test("src carries its version", () => {
  assert.match(readFileSync(new URL("../../src/version.txt", import.meta.url), "utf8"), /^\d+\.\d+\.\d+\n$/);
});
