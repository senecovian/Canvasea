import { test } from "node:test";
import assert from "node:assert/strict";
import { createWrap, edgePush, keepIn, leavePush, pace, panBoost, strongest, wrapPoint } from "../../src/core/wrap.mjs";

const box = { left: 0, top: 40, right: 1000, bottom: 800 };

test("a point at an edge goes to the opposite side", () => {
  assert.deepEqual(wrapPoint({ x: 500, y: 300 }, box), { x: 500, y: 300 });
  assert.deepEqual(wrapPoint({ x: 999, y: 300 }, box), { x: 6, y: 300 });
  assert.deepEqual(wrapPoint({ x: 0, y: 40 }, box), { x: 994, y: 794 });
  assert.deepEqual(wrapPoint(wrapPoint({ x: 999, y: 799 }, box), box), { x: 6, y: 46 });
});

test("the drag distance carries on across a loop", () => {
  const wrap = createWrap(900, 300);
  const to = wrap.aim({ x: 999, y: 300 }, box, 0);
  assert.deepEqual(wrap.delta({ x: 998, y: 300 }, 1), { dx: 98, dy: 0 });
  assert.equal(wrap.aim({ x: 999, y: 300 }, box, 2), null);
  assert.deepEqual(wrap.delta(to, 3), { dx: 99, dy: 0 });
  assert.deepEqual(wrap.delta({ x: to.x + 10, y: 300 }, 4), { dx: 109, dy: 0 });
});

test("a warp that was not seen is sent again", () => {
  const wrap = createWrap(900, 300);
  const to = wrap.aim({ x: 999, y: 300 }, box, 0);
  assert.equal(wrap.pending(), true);
  assert.equal(wrap.aim({ x: 999, y: 310 }, box, 20), null);
  assert.deepEqual(wrap.aim({ x: 999, y: 320 }, box, 50), { x: to.x, y: 320 });
  wrap.delta({ x: to.x, y: 320 }, 60);
  assert.equal(wrap.pending(), false);
});

test("a cursor that never moves leaves the drag as it was", () => {
  const wrap = createWrap(900, 300);
  wrap.aim({ x: 999, y: 300 }, box, 0);
  wrap.delta({ x: 999, y: 300 }, 400);
  assert.deepEqual(wrap.delta({ x: 100, y: 300 }, 500), { dx: -800, dy: 0 });
});

test("an edge pushes only when the pointer heads into it", () => {
  const from = { x: 500, y: 300 };
  assert.deepEqual(edgePush({ x: 700, y: 300 }, from, box), { x: 0, y: 0 });
  assert.deepEqual(edgePush({ x: 982, y: 300 }, from, box), { x: 0.6, y: 0 });
  assert.deepEqual(edgePush({ x: 1500, y: 20 }, from, box), { x: 1.2, y: -1.2 });
  assert.deepEqual(edgePush({ x: 990, y: 300 }, { x: 995, y: 300 }, box), { x: 0, y: 0 });
});

test("a held edge pan speeds up to three times", () => {
  assert.equal(panBoost(0), 1);
  assert.equal(panBoost(450), 2);
  assert.equal(panBoost(5000), 3);
});

test("a moved item stops at the screen edge and pushing on pans", () => {
  const view = { width: 1000, height: 600 };
  const area = { x: 100, y: 100, w: 400, h: 300, top: 30 };
  assert.deepEqual(keepIn(area, { x: 700, y: 0 }, view), { x: -100, y: 30 });
  assert.deepEqual(keepIn(area, { x: -40, y: 400 }, view), { x: 40, y: -100 });
  assert.deepEqual(leavePush(area, 500, 0, view), { x: 0, y: 0 });
  assert.deepEqual(leavePush(area, 628, 0, view), { x: 0.3, y: 0 });
  assert.deepEqual(leavePush(area, -2000, 2000, view), { x: -1.2, y: 1.2 });
  assert.deepEqual(keepIn({ x: -50, y: 40, w: 1100, h: 400, top: 30 }, { x: -50, y: 40 }, view), { x: 0, y: 0 });
  assert.deepEqual(strongest({ x: 1, y: 0 }, { x: -0.5, y: -0.2 }), { x: 1, y: -0.2 });
});

test("a corner pans no faster than an edge", () => {
  const { x, y } = pace({ x: 1.2, y: 1.2 });
  assert.ok(Math.abs(Math.hypot(x, y) - 1.2) < 1e-9);
  assert.deepEqual(pace({ x: 0.5, y: 0 }), { x: 0.5, y: 0 });
});
