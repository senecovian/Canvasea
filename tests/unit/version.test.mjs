import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { channelSource, newer, wanted } from "../../src/core/version.mjs";
import { releases } from "../../src/core/changelog.mjs";
import { valid } from "../../src/core/settings.mjs";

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

test("the popup shows only the releases between two versions", () => {
  const log = "# Changelog\n\n## 1.2.0\n\n- c\n\n## 1.1.0\n\n### Added\n\n- **b** `x`\n\n## 1.0.0\n\n- a\n";
  assert.deepEqual(releases(log, "1.0.0", "1.1.0"), [{ version: "1.1.0", lines: [{ head: true, text: "Added" }, { head: false, text: "b x" }] }]);
});

test("the changelog has an entry for the shipped version", () => {
  const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  assert.ok(read("CHANGELOG.md").includes(`## ${read("src/version.txt").trim()}\n`));
});

test("updates ask unless set otherwise", () => {
  assert.equal(valid("updateMode", undefined), "ask");
  assert.equal(valid("updateMode", "off"), "off");
});

test("the text cursor is wide enough to survive a scaled page", () => {
  assert.match(readFileSync(new URL("../../src/canvasfox.js", import.meta.url), "utf8"), /pref\("ui\.caretWidth", 2\)/);
});

test("the map stacks above the cards", () => {
  assert.match(readFileSync(new URL("../../src/css/look.css", import.meta.url), "utf8"), /\.cv-map \{[^}]*z-index: 2147483645;/);
});
