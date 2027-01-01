import { bounds, contains, intersects } from "./geometry.mjs";

const SHAPES = new Set(["line", "arrow", "rect", "ellipse"]);
const boxes = new WeakMap();

const round = v => Math.round(v * 10) / 10;

export const newId = prefix => `${prefix}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const startStroke = (tool, color, size, x, y, pressure) => ({ id: newId("ink-"), tool, color, size, points: [[round(x), round(y), round(pressure)]] });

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

export const moveStroke = (stroke, dx, dy) => ({ ...stroke, points: stroke.points.map(([x, y, p]) => [round(x + dx), round(y + dy), p]) });

export function strokeRect(stroke) {
  const { points } = stroke;
  const known = boxes.get(points);
  if (known?.count === points.length) {
    return known.box;
  }
  let [[x1, y1]] = points;
  let [x2, y2] = [x1, y1];
  for (const [x, y] of points) {
    x1 = Math.min(x1, x);
    y1 = Math.min(y1, y);
    x2 = Math.max(x2, x);
    y2 = Math.max(y2, y);
  }
  const box = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  boxes.set(points, { count: points.length, box });
  return box;
}

export const inkWidth = ({ tool, size }) => (tool === "marker" ? size * 4 : tool === "eraser" ? size * 5 : tool === "arrow" ? size * 5 + 16 : size * 1.6);

export function inkBox(stroke) {
  const { x, y, w, h } = strokeRect(stroke);
  const pad = inkWidth(stroke);
  return { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 };
}

function toSegment(x, y, [x1, y1], [x2, y2]) {
  const length = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const t = length ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length)) : 0;
  return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1));
}

function outline({ tool, points }) {
  if (tool !== "rect" && tool !== "ellipse") {
    return points;
  }
  const { x, y, w, h } = strokeRect({ points });
  if (tool === "rect") {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  }
  return Array.from({ length: 33 }, (_, i) => {
    const a = (i / 16) * Math.PI;
    return [x + (w / 2) * (1 + Math.cos(a)), y + (h / 2) * (1 + Math.sin(a))];
  });
}

export function touches(stroke, x, y, slack) {
  const box = inkBox(stroke);
  if (!contains({ x: box.x - slack, y: box.y - slack, w: box.w + slack * 2, h: box.h + slack * 2 }, x, y)) {
    return false;
  }
  const reach = slack + (stroke.tool === "marker" ? stroke.size * 2 : stroke.size / 2);
  const line = outline(stroke);
  return line.length === 1 ? Math.hypot(x - line[0][0], y - line[0][1]) <= reach : line.slice(1).some((p, i) => toSegment(x, y, line[i], p) <= reach);
}

function cuts({ x, y, w, h }, [x1, y1], [x2, y2]) {
  let from = 0;
  let to = 1;
  for (const [step, room] of [[x1 - x2, x1 - x], [x2 - x1, x + w - x1], [y1 - y2, y1 - y], [y2 - y1, y + h - y1]]) {
    if (!step && room < 0) {
      return false;
    }
    if (step < 0) {
      from = Math.max(from, room / step);
    } else if (step > 0) {
      to = Math.min(to, room / step);
    }
  }
  return from <= to;
}

export function crosses(stroke, rect) {
  const line = outline(stroke);
  return intersects(inkBox(stroke), rect) && (line.length === 1 ? contains(rect, ...line[0]) : line.slice(1).some((p, i) => cuts(rect, line[i], p)));
}

export function splitByView(strokes, view) {
  const seen = stroke => {
    const pad = inkWidth(stroke) / 2;
    return stroke.tool !== "eraser" && crosses(stroke, { x: view.x - pad, y: view.y - pad, w: view.w + pad * 2, h: view.h + pad * 2 });
  };
  const left = strokes.filter(stroke => !seen(stroke));
  return { any: left.length < strokes.length, left: left.some(s => s.tool !== "eraser") ? left : [] };
}

export const strokesBox = strokes => bounds(strokes.map(strokeRect));
