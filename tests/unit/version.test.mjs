import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { channelSource, newer, wanted } from "../../src/core/version.mjs";

test("only a higher version counts as an update", () => {
  assert.ok(newer("0.3.1", "0.3.0\n"));
  assert.ok(newer("1.0", "0.9.9"));
  assert.ok(!newer("0.3.0", "0.3.0"));
  assert.ok(!newer("404: Not Found", "0.3.0"));
});

test("each channel reads its own branch", () => {
  assert.match(channelSource("stable").version, /\/main\/src\/version\.txt$/);
  assert.match(channelSource("nightly").version, /\/nightly\/src\/version\.txt$/);
  assert.match(channelSource("nightly").archive, /refs\/heads\/nightly$/);
});

test("only going back to stable replaces a nightly build with an older version", () => {
  assert.ok(wanted("1.3.0.2", "1.3.0.1"));
  assert.ok(wanted("1.4.0", "1.3.0.9"));
  assert.ok(!wanted("1.3.0", "1.3.0.1"));
  assert.ok(wanted("1.3.0", "1.3.0.1", true));
  assert.ok(!wanted("1.2.0", "1.3.0", true));
  assert.ok(!wanted("404: Not Found", "1.3.0.1", true));
});

test("src carries its version", () => {
  assert.match(readFileSync(new URL("../../src/version.txt", import.meta.url), "utf8"), /^\d+(\.\d+){2,3}\n$/);
});
