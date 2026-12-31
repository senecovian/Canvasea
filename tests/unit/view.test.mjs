import { test } from "node:test";
import assert from "node:assert/strict";
import { atRest, comfortable, focusCamera, holds, linkPath, liveSet, project, snapTarget, browsing, pageZoom, restZoom, stepFactor, stepZoom, LIVE_LIMIT, titleSeen } from "../../src/core/view.mjs";
import { valid } from "../../src/core/settings.mjs";

const card = (x, y = 0) => ({ x, y, w: 1280, h: 800 });

test("focus shows a viewport sized card at 85% or full size", () => {
  const cam = focusCamera(card(500, 300), 1280, 800);
  assert.deepEqual(project(cam, card(500, 300)), { x: 96, y: 60, w: 1088, h: 680 });
  assert.deepEqual(project(focusCamera(card(500, 300), 1280, 800, 1), card(500, 300)), { x: 0, y: 0, w: 1280, h: 800 });
  assert.equal(atRest(cam.k), 0.85);
  assert.equal(atRest(0.5), null);
  assert.ok(comfortable(cam, card(500, 300), 1280, 800));
  assert.ok(!comfortable(cam, card(5000), 1280, 800));
});

test("live set is capped, keeps the selected card and drops far ones", () => {
  const cards = new Map(Array.from({ length: 40 }, (_, i) => [i, card(i * 1400)]));
  assert.deepEqual([...liveSet({ x: 0, y: 0, k: 1 }, cards, 1280, 800, 30)], [30, 0]);
  assert.equal(liveSet({ x: 0, y: 0, k: 0.15 }, cards, 100000, 800, 0).size, LIVE_LIMIT);
});

test("link leaves the side facing the child", () => {
  assert.ok(linkPath(card(0), card(2000)).startsWith("M1280 400"));
  assert.ok(linkPath(card(0), card(0, 2000)).startsWith("M640 800"));
});

test("settings fall back on unknown values and the live limit is adjustable", () => {
  assert.equal(valid("zoom", 90), 90);
  assert.equal(valid("zoom", 55), 85);
  assert.equal(valid("toolbarHidden", "help,nope,zoom"), "zoom,help");
  assert.equal(valid("toolbarHidden", ""), "");
  assert.equal(valid("ghost", 42), 42);
  assert.equal(valid("ghost", 0), 0);
  assert.equal(valid("ghost", -3), 1);
  assert.equal(valid("ghost", 1e9), 86400);
  const cards = new Map(Array.from({ length: 12 }, (_, i) => [i, card(i * 1400)]));
  assert.equal(liveSet({ x: 0, y: 0, k: 0.15 }, cards, 100000, 800, 0, 4).size, 4);
});

test("zooming in snaps to the page under the pointer once past the threshold", () => {
  const cards = new Map([[1, card(0)], [2, card(2000)]]);
  const cam = { x: 0, y: 0, k: 0.5 };
  assert.equal(snapTarget(cam, cards, { x: 1100, y: 100 }, 1.25), 2);
  assert.equal(snapTarget(cam, cards, { x: 100, y: 100 }, 1.25), 1);
  assert.equal(snapTarget(cam, cards, { x: 800, y: 100 }, 1.25), null);
  assert.equal(snapTarget(cam, cards, { x: 100, y: -20 }, 1.25), 1);
  assert.equal(snapTarget(cam, cards, { x: 100, y: -60 }, 1.25), null);
  assert.equal(snapTarget(cam, cards, { x: 100, y: 100 }, 0.8), null);
  assert.equal(snapTarget({ ...cam, k: 0.2 }, cards, { x: 100, y: 100 }, 1.25), null);
  assert.equal(snapTarget({ ...cam, k: 1 }, cards, { x: 100, y: 100 }, 1.25), null);
});

test("zoom buttons stop at page zoom and full size", () => {
  const next = (k, factor) => Math.round(k * stepFactor(k, factor, 0.85) * 1000) / 1000;
  assert.deepEqual([next(0.7, 1.25), next(0.85, 1.25), next(1, 1.25)], [0.85, 1, 1.25]);
  assert.deepEqual([next(1.2, 0.8), next(1, 0.8), next(0.85, 0.8)], [1, 0.85, 0.68]);
});

test("tab strip shows at the resting zoom and above", () => {
  assert.ok(browsing(0.8, 0.8));
  assert.ok(browsing(1, 0.8));
  assert.ok(!browsing(0.79, 0.8));
});

test("page zoom makes up for the canvas zoom unless chosen", () => {
  assert.equal(pageZoom(null, 0.8), 1.25);
  assert.equal(pageZoom(undefined, 1), 1);
  assert.equal(pageZoom(0.9, 0.8), 0.9);
  assert.equal(stepZoom(1.25, 1), 1.43);
  assert.equal(stepZoom(1.25, -1), 1.1);
  assert.equal(stepZoom(5, 1), 5);
});

test("a page title counts as seen only when it is on screen, big enough and uncovered", () => {
  const box = { x: 100, y: 100, w: 600, h: 400 };
  assert.equal(titleSeen(box, 1, [], 1000, 800), true);
  assert.equal(titleSeen({ ...box, x: 2000 }, 1, [], 1000, 800), false);
  assert.equal(titleSeen({ ...box, w: 60 }, 1, [], 1000, 800), false);
  assert.equal(titleSeen(box, 1, [{ x: 0, y: 0, w: 900, h: 700, z: 2 }], 1000, 800), false);
});

test("page zoom returns to the resting zoom after zooming out from full size", () => {
  assert.equal(restZoom(1, 0.85, 0.85), 1);
  assert.equal(restZoom(1.3, 0.85, 1), 1);
  assert.equal(restZoom(0.9, 0.85, 1), 1);
  assert.equal(restZoom(0.79, 0.85, 1), 0.85);
  assert.equal(restZoom(0.85, 0.85, 1), 0.85);
});

test("a remembered view counts only while it holds the page centre", () => {
  const cam = { x: 0, y: 0, k: 0.5 };
  assert.ok(holds(cam, card(0), 1280, 800));
  assert.ok(holds(cam, card(1800), 1280, 800));
  assert.ok(!holds(cam, card(2000), 1280, 800));
});

test("cursor looping and edge panning are on unless turned off", () => {
  assert.equal(valid("loop", "nope"), true);
  assert.equal(valid("edgePan", false), false);
});
