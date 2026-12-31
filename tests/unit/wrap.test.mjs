import { test } from "node:test";
import assert from "node:assert/strict";
import { createWrap, wrapPoint } from "../../src/core/wrap.mjs";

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

test("a cursor that never moves leaves the drag as it was", () => {
  const wrap = createWrap(900, 300);
  wrap.aim({ x: 999, y: 300 }, box, 0);
  wrap.delta({ x: 999, y: 300 }, 400);
  assert.deepEqual(wrap.delta({ x: 100, y: 300 }, 500), { dx: -800, dy: 0 });
});
