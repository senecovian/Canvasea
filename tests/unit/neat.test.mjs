import { test } from "node:test";
import assert from "node:assert/strict";
import { neat } from "../../src/core/neat.mjs";
import { splitByView } from "../../src/core/strokes.mjs";

const wobble = (x, y, i) => [x + Math.sin(i * 1.7), y + Math.cos(i * 1.3), 0.5];
const along = corners => corners.slice(1).flatMap(([x2, y2], n) => Array.from({ length: 30 }, (_, i) => wobble(corners[n][0] + ((x2 - corners[n][0]) * i) / 29, corners[n][1] + ((y2 - corners[n][1]) * i) / 29, i)));
const curve = f => Array.from({ length: 121 }, (_, i) => wobble(...f(i / 120), i));
const pen = points => ({ id: "a", tool: "pen", color: "#000", size: 4, points });
const spots = points => new Set(points.map(String)).size;

test("a rough line turns straight and level", () => {
  const { points } = neat(pen(along([[0, 0], [200, 6]])));
  assert.equal(points.length, 2);
  assert.equal(points[0][1], points[1][1]);
});

test("a rough box gets four square corners", () => {
  const { points } = neat(pen(along([[0, 0], [200, 5], [196, 100], [-4, 96], [1, 3]])));
  assert.equal(new Set(points.map(p => p[0])).size, 2);
  assert.equal(new Set(points.map(p => p[1])).size, 3);
  assert.equal(spots(points), 5);
});

test("a rough circle turns round", () => {
  const { points } = neat(pen(curve(t => [100 + 60 * Math.cos(t * 6.4), 100 + 56 * Math.sin(t * 6.4)])));
  const [x, y] = [0, 1].map(axis => (Math.min(...points.map(p => p[axis])) + Math.max(...points.map(p => p[axis]))) / 2);
  const radii = points.map(p => Math.hypot(p[0] - x, p[1] - y));
  assert.ok(Math.max(...radii) - Math.min(...radii) < 0.5);
});

test("a wave stays a curve and keeps its ends", () => {
  const rough = pen(curve(t => [200 * t, 30 * Math.sin(t * 12.5)]));
  const { points } = neat(rough);
  assert.ok(points.length > 20);
  assert.ok(Math.hypot(points[0][0] - rough.points[0][0], points[0][1] - rough.points[0][1]) < 3);
});

test("shape tools, erasers and dots stay as drawn", () => {
  const line = { ...pen([[0, 0, 0.5], [9, 9, 0.5]]), tool: "line" };
  assert.equal(neat(line), line);
  const dot = pen([[0, 0, 0.5]]);
  assert.equal(neat(dot), dot);
});

test("clear takes only the strokes in view", () => {
  const view = { x: 0, y: 0, w: 100, h: 100 };
  const near = pen([[10, 10, 0.5], [50, 50, 0.5]]);
  const away = pen([[500, 500, 0.5], [550, 550, 0.5]]);
  const around = { ...pen([[-300, -300, 0.5], [400, 400, 0.5]]), tool: "rect" };
  assert.deepEqual(splitByView([near, away, around], view), { any: true, left: [away, around] });
  assert.deepEqual(splitByView([near, { ...near, tool: "eraser" }], view), { any: true, left: [] });
  assert.equal(splitByView([away], view).any, false);
});
