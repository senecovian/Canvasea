import { createNote, SHEET } from "./notes.mjs";
import { newId } from "./strokes.mjs";

const finite = n => typeof n?.id === "string" && [n.x, n.y, n.w, n.h].every(Number.isFinite) && Array.isArray(n.strokes);
const drawn = s => Array.isArray(s?.points) && s.points.length > 0;

export const createBoard = (id = newId("board-")) => ({ id, used: 0, notes: new Map(), sheet: { id: SHEET, strokes: [] } });

export const isBlank = board => !board.notes.size && !board.sheet.strokes.length;

function read({ id, used, notes, sheet }) {
  const board = createBoard(id);
  board.used = used ?? 0;
  for (const note of (notes ?? []).filter(finite)) {
    board.notes.set(note.id, createNote(note.id, note));
  }
  board.sheet.strokes = (sheet ?? []).filter(drawn).map(s => (s.id ? s : { id: newId("ink-"), ...s }));
  return board;
}

export function parseBoards(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data.boards) && !Array.isArray(data.notes)) {
    throw new Error("Canvasfox: unknown notes file");
  }
  return (data.boards ?? [{ ...data, id: "main" }]).map(read);
}

export const serializeBoards = boards =>
  JSON.stringify({ version: 2, boards: boards.map(({ id, used, notes, sheet }) => ({ id, used, notes: [...notes.values()], sheet: sheet.strokes })) });

export const latest = boards => [...boards].filter(b => !isBlank(b)).sort((a, b) => b.used - a.used)[0] ?? null;
