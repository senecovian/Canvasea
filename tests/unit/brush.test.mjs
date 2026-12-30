import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultBrush, inked, inkOf, nextSize, restoreBrush, sized, sizeOf, withTool } from "../../src/core/brush.mjs";
import { extend, startStroke } from "../../src/core/strokes.mjs";

test("width and ink leave the text tool; eraser ink goes to the pen", () => {
  const text = withTool(defaultBrush(), "text");
  assert.equal(sized(text, 8).name, "pen");
  assert.equal(inked(withTool(text, "eraser"), "#e5484d").name, "pen");
  assert.equal(inked(text, "#e5484d").name, "text");
  assert.equal(sized(withTool(text, "eraser"), 8).name, "eraser");
});

test("highlighter keeps its own ink and width", () => {
  const marker = sized(withTool(defaultBrush(), "marker"), 16);
  assert.equal(inkOf(marker), "#ffc53d");
  assert.equal(sizeOf(withTool(marker, "pen")), 4);
  assert.equal(nextSize(marker, 1), 16);
  assert.equal(nextSize(marker, -1), 8);
});

test("saved brush is validated", () => {
  assert.deepEqual(restoreBrush("nope"), defaultBrush());
  assert.equal(restoreBrush('{"pen":{"ink":"red","size":8}}').pen.size, 8);
  assert.equal(restoreBrush('{"pen":{"ink":"red","size":8}}').pen.ink, "#1d1d1f");
});

test("shift snaps lines to 45 degrees and boxes to squares", () => {
  const box = startStroke("rect", "#000", 4, 0, 0, 0.5);
  extend(box, 30, -10, 0.5, true);
  assert.deepEqual(box.points[1].slice(0, 2), [30, -30]);
});
