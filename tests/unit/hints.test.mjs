import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, hintText, HINTS } from "../../src/core/hints.mjs";

test("hints advance as each action happens", () => {
  assert.equal(advance(0, { browsing: true }), 0);
  assert.equal(advance(0, { browsing: false }), 1);
  assert.equal(advance(1, { browsing: true }), 2);
  assert.equal(advance(2, { browsing: true, linked: true }), 3);
});

test("each hint shows only where it applies", () => {
  assert.match(hintText(0, true, "Ctrl"), /Hold Ctrl/);
  assert.equal(hintText(0, false, "Ctrl"), null);
  assert.equal(hintText(1, true, "Ctrl"), null);
  assert.ok(hintText(1, false, "Ctrl"));
  assert.equal(hintText(HINTS.length, true, "Ctrl"), null);
});
