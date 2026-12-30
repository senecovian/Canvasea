import { test } from "node:test";
import assert from "node:assert/strict";
import { createBoard, latest, parseBoards, serializeBoards } from "../../src/core/boards.mjs";
import { commit, createHistory, createNote, step, wrap } from "../../src/core/notes.mjs";
import { extend, moveStroke, startStroke, strokeRect, touches } from "../../src/core/strokes.mjs";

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

test("export text wraps by words, then letters", () => {
  const measure = t => t.length;
  assert.deepEqual(wrap("one two three", measure, 7), ["one two ", "three"]);
  assert.deepEqual(wrap("abcdefgh\nx", measure, 3), ["abc", "def", "gh", "x"]);
});

test("old notes files become one board and bad entries are dropped", () => {
  const good = createNote("a", { x: 0, y: 0, w: 1, h: 1 });
  const [board] = parseBoards(JSON.stringify({ notes: [good, { id: "b" }], sheet: [{ tool: "pen", points: [[4, 9, 0.5]] }, {}] }));
  assert.equal(board.id, "main");
  assert.deepEqual([...board.notes.values()], [good]);
  assert.equal(board.sheet.strokes.length, 1);
  assert.ok(board.sheet.strokes[0].id);
  assert.throws(() => parseBoards("{"));
  assert.throws(() => parseBoards("{}"));
});

test("boards survive a round trip and the latest used one wins", () => {
  const [a, b, blank] = ["a", "b", "c"].map(createBoard);
  Object.assign(blank, { used: 9 });
  for (const [board, used] of [[a, 1], [b, 2]]) {
    board.used = used;
    board.notes.set("n", createNote("n", { x: 1, y: 2, text: board.id }));
  }
  const back = parseBoards(serializeBoards([a, b, blank]));
  assert.deepEqual(back, [a, b, blank]);
  assert.equal(latest(back).id, "b");
  assert.equal(latest([blank]), null);
});

test("strokes report bounds, move and are hit on the line only", () => {
  const stroke = { id: "s", tool: "pen", size: 2, points: [[4, 9, 0.5], [-1, 2, 0.5]] };
  assert.deepEqual(strokeRect(stroke), { x: -1, y: 2, w: 5, h: 7 });
  assert.deepEqual(strokeRect(moveStroke(stroke, 10, 10)), { x: 9, y: 12, w: 5, h: 7 });
  const box = { id: "r", tool: "rect", size: 2, points: [[0, 0, 0.5], [100, 100, 0.5]] };
  assert.ok(touches(box, 100, 50, 3));
  assert.ok(!touches(box, 50, 50, 3));
});
