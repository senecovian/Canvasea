import { test } from "node:test";
import assert from "node:assert/strict";
import { createSources, LINK_MS, TEXT_MS } from "../../src/core/sources.mjs";
import { linkMid } from "../../src/core/view.mjs";
import { toMarkdown } from "../../src/core/export.mjs";

test("a link label is used once and expires", () => {
  const s = createSources();
  s.link(1, "  Tide \n tables ", 0);
  assert.equal(s.take(1, 10), "Tide tables");
  assert.equal(s.take(1, 10), null);
  s.link(1, "Old", 0);
  assert.equal(s.take(1, LINK_MS), null);
});

test("text finds the page it was copied from", () => {
  const s = createSources();
  s.text({ text: "low tide\nat six", url: "https://a.test/x", title: "Tides" }, 0);
  s.text({ text: "secret", url: "about:config", title: "" }, 0);
  assert.deepEqual(s.find("low tide at six", 1), { url: "https://a.test/x", title: "Tides" });
  assert.equal(s.find("secret", 1), null);
  assert.equal(s.find("low tide at six", TEXT_MS), null);
});

test("arrow midpoint and gap", () => {
  assert.deepEqual(linkMid({ x: 0, y: 0, w: 100, h: 100 }, { x: 300, y: 0, w: 100, h: 100 }), { x: 200, y: 50, gap: 200 });
});

test("markdown keeps the source of a clipping", () => {
  const notes = [{ text: "low tide", source: { url: "https://a.test/x", title: "Tides" }, group: null }];
  assert.match(toMarkdown({ pages: [], notes, groups: [] }), /low tide\n\n\[Tides\]\(https:\/\/a\.test\/x\)/);
});
