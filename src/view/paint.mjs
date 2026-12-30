import { intersects } from "../core/geometry.mjs";
import { autoInk, INKS, lineStep, NOTE, PAPERS, wrap } from "../core/notes.mjs";
import { inkBox } from "../core/strokes.mjs";

const cache = new WeakMap();

function trace({ tool, size, points }) {
  const path = new Path2D();
  const [x1, y1] = points[0];
  const [x2, y2] = points.at(-1);
  if (tool === "rect") {
    path.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  } else if (tool === "ellipse") {
    path.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, Math.PI * 2);
  } else if (tool === "line" || tool === "arrow") {
    path.moveTo(x1, y1);
    path.lineTo(x2, y2);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 8 + size * 2;
    for (const side of tool === "arrow" ? [-0.5, 0.5] : []) {
      path.moveTo(x2, y2);
      path.lineTo(x2 - head * Math.cos(angle + side), y2 - head * Math.sin(angle + side));
    }
  } else {
    path.moveTo(x1, y1);
    for (let i = 1; i < points.length; i++) {
      const [px, py] = points[i - 1];
      path.quadraticCurveTo(px, py, (px + points[i][0]) / 2, (py + points[i][1]) / 2);
    }
    path.lineTo(x2 + (points.length === 1 ? 0.01 : 0), y2);
  }
  return path;
}

function pathOf(stroke) {
  const known = cache.get(stroke.points);
  if (known?.count === stroke.points.length) {
    return known.path;
  }
  const path = trace(stroke);
  cache.set(stroke.points, { count: stroke.points.length, path });
  return path;
}

function pressed(ctx, { size, points }) {
  let [mx, my] = points[0];
  for (let i = 1; i < points.length; i++) {
    const [x, y, pressure] = points[i];
    const [px, py] = points[i - 1];
    ctx.lineWidth = size * (0.4 + pressure * 1.2);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    [mx, my] = [(px + x) / 2, (py + y) / 2];
    ctx.quadraticCurveTo(px, py, mx, my);
    ctx.stroke();
  }
}

export function paint(ctx, strokes, auto = INKS[0], view = null) {
  ctx.lineCap = ctx.lineJoin = "round";
  for (const stroke of strokes) {
    const { tool, color, size, points } = stroke;
    if (view && !intersects(view, inkBox(stroke))) {
      continue;
    }
    ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    ctx.globalAlpha = tool === "marker" ? 0.38 : 1;
    ctx.strokeStyle = color === INKS[0] ? auto : color;
    ctx.lineWidth = tool === "marker" ? size * 4 : tool === "eraser" ? size * 5 : size;
    if (tool === "pen" && points.some(p => p[2] !== points[0][2])) {
      pressed(ctx, stroke);
    } else {
      ctx.stroke(pathOf(stroke));
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

export function exportCanvas(doc, note, picture = null, scale = 2) {
  const height = note.h - NOTE.head;
  const make = () => {
    const canvas = doc.createElement("canvas");
    canvas.width = note.w * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    return [canvas, ctx];
  };
  const auto = autoInk(note.paper, false);
  const [ink, inkCtx] = make();
  paint(inkCtx, note.strokes, auto);
  const [out, ctx] = make();
  ctx.fillStyle = PAPERS[note.paper];
  ctx.fillRect(0, 0, note.w, height);
  ctx.fillStyle = note.paper === "dark" ? "rgb(255 255 255 / 0.16)" : "rgb(0 0 0 / 0.12)";
  const step = lineStep(note);
  for (let y = step; note.pattern !== "plain" && y < height; y += step) {
    if (note.pattern !== "dots") {
      ctx.fillRect(0, y, note.w, 1);
    }
    for (let x = step; note.pattern !== "lines" && x < note.w; x += step) {
      if (note.pattern === "dots") {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else {
        ctx.fillRect(x, y - step, 1, step);
      }
    }
  }
  if (picture) {
    ctx.drawImage(picture, 0, 0, note.w, height);
  }
  ctx.fillStyle = note.color ?? auto;
  ctx.font = `${note.font}px system-ui`;
  ctx.textBaseline = "middle";
  wrap(note.text, t => ctx.measureText(t).width, note.w - 28).forEach((line, i) => ctx.fillText(line, 14, 10 + step * (i + 0.5)));
  ctx.drawImage(ink, 0, 0, note.w, height);
  return out;
}
