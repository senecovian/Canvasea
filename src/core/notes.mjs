export const NOTE = { w: 480, h: 360, minW: 260, minH: 180, head: 32 };
export const TOOLS = [["text", "Type"], ["pen", "Pen"], ["marker", "Highlighter"], ["eraser", "Eraser"], ["line", "Line"], ["arrow", "Arrow"], ["rect", "Rectangle"], ["ellipse", "Ellipse"]];
export const INKS = ["#1d1d1f", "#6b7280", "#ffffff", "#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0a84ff", "#8e4ec6", "#e93d82"];
export const SIZES = [2, 4, 8, 16];
export const PAPERS = { yellow: "#fff3b0", white: "#ffffff", pink: "#ffdbe6", blue: "#d6ebff", green: "#d9f5dd", dark: "#26272b" };
export const PATTERNS = ["plain", "lines", "grid", "dots"];
export const SPACING = 24;
export const LIGHT_INK = "#f5f5f7";
const SHAPES = new Set(["line", "arrow", "rect", "ellipse"]);
const HISTORY = 100;

export const SHEET = "sheet";

export const createNote = (id, rect) => ({ id, ...rect, z: 1, paper: "yellow", pattern: "plain", text: "", color: null, strokes: [] });

const round = v => Math.round(v * 10) / 10;

export const startStroke = (tool, color, size, x, y, pressure) => ({ tool, color, size, points: [[round(x), round(y), round(pressure)]] });

function constrain(tool, [x0, y0], x, y) {
  const dx = x - x0;
  const dy = y - y0;
  if (tool === "rect" || tool === "ellipse") {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return [x0 + side * (Math.sign(dx) || 1), y0 + side * (Math.sign(dy) || 1)];
  }
  const angle = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
  return [x0 + Math.hypot(dx, dy) * Math.cos(angle), y0 + Math.hypot(dx, dy) * Math.sin(angle)];
}

export function extend(stroke, x, y, pressure, snap = false) {
  if (snap && SHAPES.has(stroke.tool)) {
    [x, y] = constrain(stroke.tool, stroke.points[0], x, y);
  }
  const point = [round(x), round(y), round(pressure)];
  const last = stroke.points.at(-1);
  if (SHAPES.has(stroke.tool)) {
    stroke.points = [stroke.points[0], point];
  } else if (Math.hypot(x - last[0], y - last[1]) >= 1) {
    stroke.points.push(point);
  }
}

export const createHistory = () => ({ past: [], future: [] });

export function commit(note, history, strokes) {
  history.past.push(note.strokes);
  history.past.splice(0, history.past.length - HISTORY);
  history.future = [];
  note.strokes = strokes;
}

export function step(note, history, back) {
  const [from, to] = back ? [history.past, history.future] : [history.future, history.past];
  if (!from.length) {
    return false;
  }
  to.push(note.strokes);
  note.strokes = from.pop();
  return true;
}

export const isEmpty = note => !note.text.trim() && !note.strokes.length;

export function parseNotes(text) {
  const data = JSON.parse(text);
  return data.notes.filter(n => typeof n.id === "string" && [n.x, n.y, n.w, n.h].every(Number.isFinite) && Array.isArray(n.strokes));
}

export function parseSheet(text) {
  const { sheet } = JSON.parse(text);
  return Array.isArray(sheet) ? sheet.filter(s => Array.isArray(s?.points) && s.points.length) : [];
}

export function strokeRect({ points }) {
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function wrap(text, measure, width) {
  return text.split("\n").flatMap(paragraph => {
    const lines = [""];
    for (const word of paragraph.split(/(?<= )/)) {
      if (lines.at(-1) && measure((lines.at(-1) + word).trimEnd()) > width) {
        lines.push("");
      }
      for (const char of word) {
        if (lines.at(-1) && char !== " " && measure(lines.at(-1) + char) > width) {
          lines.push("");
        }
        lines[lines.length - 1] += char;
      }
    }
    return lines;
  });
}
