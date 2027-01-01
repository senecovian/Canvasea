import { test } from "node:test";
import assert from "node:assert/strict";
import { toMarkdown } from "../../src/core/export.mjs";
import { intersects } from "../../src/core/geometry.mjs";
import { anywhere, bindable, combo, keymap, keysOf, parseKeys } from "../../src/core/keys.mjs";
import { follow } from "../../src/core/layout.mjs";
import { tidy } from "../../src/core/tidy.mjs";
import { search } from "../../src/core/search.mjs";
import { snap } from "../../src/core/snap.mjs";

const press = (key, mods = {}) => combo({ key, code: "", ...mods });

test("key names ignore shift for symbols and keep it for letters", () => {
  assert.equal(press("?", { shiftKey: true }), "?");
  assert.equal(press("g", { shiftKey: true }), "Shift+G");
  assert.equal(press("z", { metaKey: true }), "Ctrl+Z");
  assert.equal(press("Shift", { shiftKey: true }), null);
});

test("shortcuts work on keyboards with other alphabets", () => {
  assert.equal(combo({ key: "\u03b6", code: "KeyZ", ctrlKey: true }), "Ctrl+Z");
  assert.equal(combo({ key: "\u0393", code: "KeyG", shiftKey: true }), "Shift+G");
  assert.equal(combo({ key: "\u0431", code: "Comma" }), ",");
  assert.equal(combo({ key: "a", code: "KeyQ" }), "A");
  assert.equal(combo({ key: "\u00f6", code: "KeyO" }), "\u00d6");
});

test("a custom key replaces the defaults and takes over from others", () => {
  const map = keymap(parseKeys('{"tidy":"M","nope":"X"}'));
  assert.equal(map.get("M"), "tidy");
  assert.equal(map.get("T"), undefined);
  assert.deepEqual(keysOf(map, "newNote"), []);
  assert.ok(!bindable("Escape") && !bindable("ArrowUp") && bindable("Alt+Q"));
});

test("only overview and find work inside web pages", () => {
  assert.ok(anywhere("find", "Ctrl+Shift+L"));
  assert.ok(!anywhere("find", "/"));
  assert.ok(!anywhere("redo", "Ctrl+Shift+Z"));
});

test("search matches every word, title first, accents ignored", () => {
  const entries = [{ title: "Trip", more: "cafe list" }, { title: "Caf\u00e9 guide" }, { title: "Other" }];
  assert.deepEqual(search("cafe", entries).map(e => e.title), ["Caf\u00e9 guide", "Trip"]);
  assert.deepEqual(search("cafe trip", entries).map(e => e.title), ["Trip"]);
});

test("snapping lines up edges within reach", () => {
  const near = snap({ x: 104, y: 500, w: 50, h: 50 }, [{ x: 100, y: 0, w: 200, h: 100 }], 7);
  assert.deepEqual([near.dx, near.dy, near.guides.length], [-4, 0, 1]);
  assert.equal(snap({ x: 130, y: 500, w: 50, h: 50 }, [{ x: 100, y: 0, w: 300, h: 100 }], 7).guides.length, 0);
});

test("tidy keeps notes with their group and overlaps nothing", () => {
  const size = { page: [1280, 800], note: [480, 360] };
  const items = ["page", "page", "note", "note", "note"].map((kind, i) => ({ id: i, kind, x: 0, y: i, w: size[kind][0], h: size[kind][1], group: i === 4 ? null : "g" }));
  const out = tidy(items);
  assert.equal(out.length, 5);
  assert.ok(!out.some((a, i) => out.slice(i + 1).some(b => intersects(a, b))));
  const only = tidy(items.slice(2));
  assert.ok(only.every(r => Number.isFinite(r.x) && Number.isFinite(r.y)));
});

test("notes follow the nearest page when the window changes size", () => {
  const before = { x: 0, y: 0, w: 1000, h: 800 };
  const after = { x: 0, y: 0, w: 1500, h: 900 };
  assert.deepEqual(follow({ x: 1100, y: 100, w: 50, h: 50 }, [{ before, after }]), { dx: 500, dy: 0 });
});

test("markdown groups links and notes, and escapes", () => {
  const text = toMarkdown({
    pages: [{ title: "A [b]", url: "https://a.test/(x)", group: null }, { title: "B", url: "https://b.test/", group: "g" }],
    notes: [{ text: "hello", group: null }, { text: " ", group: null }],
    groups: [{ id: "g", label: "Work" }],
  });
  assert.equal(text, "- [A \\[b\\]](https://a.test/%28x%29)\n\n## Work\n\n- [B](https://b.test/)\n\n## Notes\n\nhello\n");
});
