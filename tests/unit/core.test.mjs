import { test } from "node:test";
import assert from "node:assert/strict";
import { bounds, fit, intersects, toWorld, zoomAt, MAX_K } from "../../src/core/geometry.mjs";
import { CARD, dropTarget, freeSlot, groupRect, makeRoom, refit, ROOM, settle } from "../../src/core/layout.mjs";
import { tidy, WAYS } from "../../src/core/tidy.mjs";
import { springAt } from "../../src/core/spring.mjs";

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

test("every layout keeps pages apart and groups whole", () => {
  const items = Array.from({ length: 11 }, (_, i) => ({ ...rect(i, 0, i, { group: i > 7 ? "g" : null }), w: 500 + (i % 3) * 400, h: 400 + (i % 4) * 200, kind: i === 7 ? "note" : "page", uid: `u${i}`, from: i % 3 ? `u${i - 1}` : i === 3 ? "u5" : null, site: `s${i % 2}` }));
  for (const [way] of WAYS) {
    const out = tidy(items, 1.6, way);
    assert.deepEqual(out.map(o => o.id).sort((a, b) => a - b), items.map(i => i.id), way);
    assert.equal(overlapping(out), false, way);
    const frame = groupRect(out.filter(o => o.id > 7));
    assert.ok(out.filter(o => o.id <= 7).every(o => !intersects(frame, o)), way);
  }
});

test("lines, links and sites place pages as named", () => {
  const items = [0, 1, 2, 3].map(i => ({ ...rect(i, i * 10, 0), kind: "page", uid: `u${i}`, from: i === 1 || i === 2 ? "u0" : null, site: i % 2 ? "b" : "a" }));
  const at = way => new Map(tidy(items, 1.6, way).map(o => [o.id, o]));
  assert.equal(new Set([...at("row").values()].map(o => o.y)).size, 1);
  assert.equal(new Set([...at("column").values()].map(o => o.x)).size, 1);
  const links = at("links");
  assert.ok(links.get(1).x > links.get(0).x && links.get(1).x === links.get(2).x);
  const sites = at("sites");
  assert.ok(sites.get(0).x === sites.get(2).x && sites.get(1).x === sites.get(3).x && sites.get(0).x !== sites.get(1).x);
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

test("a page dropped on another slides to the nearest free spot", () => {
  const still = { x: 0, y: 0, w: 1280, h: 800 };
  assert.deepEqual(settle({ x: 2000, y: 0, w: 1280, h: 800 }, [still]), { x: 2000, y: 0 });
  assert.deepEqual(settle({ x: 1000, y: 100, w: 1280, h: 800 }, [still]), { x: 1280 + ROOM.x, y: 100 });
  assert.deepEqual(settle({ x: 50, y: 700, w: 1280, h: 800 }, [still]), { x: 50, y: 800 + ROOM.y });
  const row = [still, { x: 1360, y: 0, w: 1280, h: 800 }];
  assert.deepEqual(settle({ x: 700, y: 10, w: 1280, h: 800 }, row), { x: 700, y: 800 + ROOM.y });
});

test("refit resizes window-sized cards without overlap", () => {
  const cards = [0, 1, 2].map(i => rect(i, i * (CARD.w + 200), 0, { fit: i < 2 }));
  assert.ok(refit(cards, { w: 1920, h: 1000 }));
  assert.deepEqual(cards.map(c => c.w), [1920, 1920, CARD.w]);
  assert.equal(overlapping(cards), false);
  assert.equal(refit(cards, { w: 1920, h: 1000 }), false);
});

test("a dropped page stays and pushes only the pages in its way", () => {
  const w = 1000;
  const h = 600;
  const row = [0, 1, 2].map(i => ({ id: i, x: i * (w + ROOM.x), y: 0, w, h }));
  const close = [{ id: 8, x: 9000, y: 0, w, h }, { id: 9, x: 9000 + w + 5, y: 0, w, h }];
  const moves = makeRoom([{ x: -900, y: 0, w, h }], [...row, ...close]);
  assert.deepEqual(moves.map(m => [m.after.id, m.after.x - m.before.x, m.after.y]), [[0, 180, 0], [1, 180, 0], [2, 180, 0]]);
  assert.deepEqual(makeRoom([{ x: 5000, y: 5000, w, h }], row), []);
});
