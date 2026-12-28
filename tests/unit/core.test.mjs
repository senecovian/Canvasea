import { test } from "node:test";
import assert from "node:assert/strict";
import { bounds, fit, intersects, toWorld, zoomAt, MAX_K } from "../../src/core/geometry.mjs";
import { CARD, dropTarget, freeSlot, groupRect, refit, tidy } from "../../src/core/layout.mjs";
import { springAt } from "../../src/core/spring.mjs";
import { checksumFor } from "../../src/core/checksum.mjs";
import { newer } from "../../src/core/version.mjs";

const rect = (id, x, y, extra) => ({ id, x, y, w: CARD.w, h: CARD.h, ...extra });
const overlapping = list => list.some((a, i) => list.slice(i + 1).some(b => intersects(a, b)));

test("zoomAt keeps the anchor fixed and clamps", () => {
  const cam = { x: 10, y: 20, k: 1 };
  const next = zoomAt(cam, 300, 200, 1.5);
  assert.deepEqual(toWorld(next, 300, 200), toWorld(cam, 300, 200));
  assert.equal(zoomAt(cam, 0, 0, 1000).k, MAX_K);
});

test("fit centers bounds", () => {
  const box = bounds([rect(1, 0, 0), rect(2, 1000, 500)]);
  const cam = fit(box, 1200, 800);
  assert.ok(cam.k <= 1);
  assert.ok(Math.abs((box.x + box.w / 2) * cam.k + cam.x - 600) < 1e-9);
});

test("freeSlot never overlaps", () => {
  const placed = [];
  for (let i = 0; i < 20; i++) {
    placed.push(freeSlot(placed, { x: 0, y: 0 }));
  }
  assert.equal(overlapping(placed), false);
});

test("tidy separates cards and groups", () => {
  const items = [1, 2, 3, 4, 5, 6, 7].map(i => rect(i, 0, 0, { group: i < 4 ? "a" : i < 6 ? "b" : null }));
  const out = tidy(items);
  assert.equal(out.length, 7);
  assert.equal(overlapping(out), false);
  const box = ids => groupRect(out.filter(o => ids.includes(o.id)));
  assert.equal(intersects(box([1, 2, 3]), box([4, 5])), false);
});

test("dropTarget picks the group under the card center", () => {
  const groups = [{ id: "g", rect: { x: 0, y: 0, w: 2000, h: 2000 } }];
  assert.equal(dropTarget(rect(1, 10, 10), groups), "g");
  assert.equal(dropTarget(rect(1, 9000, 9000), groups), null);
});

test("spring converges without overshoot", () => {
  let prev = 0;
  for (let t = 0; t <= 1; t += 0.02) {
    const { x } = springAt(t, 0, 100, 0, 18);
    assert.ok(x >= prev && x <= 100);
    prev = x;
  }
  assert.ok(100 - prev < 0.1);
});

test("refit resizes window-sized cards without overlap", () => {
  const cards = [0, 1, 2].map(i => rect(i, i * (CARD.w + 200), 0, { fit: i < 2 }));
  assert.ok(refit(cards, { w: 1920, h: 1000 }));
  assert.deepEqual(cards.map(c => c.w), [1920, 1920, CARD.w]);
  assert.equal(overlapping(cards), false);
  assert.equal(refit(cards, { w: 1920, h: 1000 }), false);
});

test("newer compares dotted versions", () => {
  assert.ok(newer("v0.10.0", "0.2.1"));
  assert.ok(!newer("0.2.0", "0.2"));
});

test("checksumFor finds the hash of one file", () => {
  const list = "AA11  setup.exe\r\nbb22  files.zip\r\n";
  assert.equal(checksumFor(list, "setup.exe"), "aa11");
  assert.equal(checksumFor(list, "files.zip"), "bb22");
  assert.equal(checksumFor(list, "other"), null);
});
