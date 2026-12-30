import { test } from "node:test";
import assert from "node:assert/strict";
import { commit, createHistory, createNote, extend, parseNotes, parseSheet, startStroke, step, strokeRect, wrap } from "../../src/core/notes.mjs";

test("strokes collect points; shapes keep two", () => {
  const pen = startStroke("pen", "#000", 4, 0, 0, 0.5);
  extend(pen, 0.2, 0, 0.5);
  extend(pen, 5, 5, 0.5);
  extend(pen, 9, 9, 0.5);
  assert.equal(pen.points.length, 3);
  const box = startStroke("rect", "#000", 4, 0, 0, 0.5);
  extend(box, 5, 5, 0.5);
  extend(box, 9, 9, 0.5);
  assert.deepEqual(box.points.map(p => p[0]), [0, 9]);
});

test("undo and redo walk the history, clear included", () => {
  const note = createNote("a", { x: 0, y: 0, w: 1, h: 1 });
  const history = createHistory();
  commit(note, history, [1]);
  commit(note, history, []);
  assert.ok(step(note, history, true));
  assert.deepEqual(note.strokes, [1]);
  assert.ok(step(note, history, false));
  assert.deepEqual(note.strokes, []);
  assert.ok(!step(note, history, false));
});

test("bad entries are dropped on load", () => {
  const good = createNote("a", { x: 0, y: 0, w: 1, h: 1 });
  assert.deepEqual(parseNotes(JSON.stringify({ notes: [good, { id: "b" }] })), [good]);
  assert.throws(() => parseNotes("{"));
});

test("export text wraps by words, then letters", () => {
  const measure = t => t.length;
  assert.deepEqual(wrap("one two three", measure, 7), ["one two ", "three"]);
  assert.deepEqual(wrap("abcdefgh\nx", measure, 3), ["abc", "def", "gh", "x"]);
});

test("canvas drawing loads and reports stroke bounds", () => {
  const stroke = { tool: "pen", points: [[4, 9, 0.5], [-1, 2, 0.5]] };
  assert.deepEqual(parseSheet(JSON.stringify({ sheet: [stroke, {}] })), [stroke]);
  assert.deepEqual(parseSheet('{"notes":[]}'), []);
  assert.deepEqual(strokeRect(stroke), { x: -1, y: 2, w: 5, h: 7 });
});
