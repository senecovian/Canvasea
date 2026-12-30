import { INKS, LIGHT_INK, NOTE, PAPERS, SPACING, wrap } from "../core/notes.mjs";

function freehand(ctx, { tool, size, points }) {
  const pressured = tool === "pen" && points.some(p => p[2] !== points[0][2]);
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0][0], points[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const [x, y, pressure] = points[i];
    const [px, py] = points[i - 1];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    if (pressured) {
      ctx.lineWidth = size * (0.4 + pressure * 1.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo((px + x) / 2, (py + y) / 2);
    }
  }
  ctx.lineTo(points.at(-1)[0], points.at(-1)[1]);
  ctx.stroke();
}

function shape(ctx, { tool, size, points }) {
  const [x1, y1] = points[0];
  const [x2, y2] = points.at(-1);
  ctx.beginPath();
  if (tool === "rect") {
    ctx.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  } else if (tool === "ellipse") {
    ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    if (tool === "arrow") {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const head = 8 + size * 2;
      for (const side of [-0.5, 0.5]) {
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle + side), y2 - head * Math.sin(angle + side));
      }
    }
  }
  ctx.stroke();
}

export function paint(ctx, strokes, auto = INKS[0]) {
  ctx.lineCap = ctx.lineJoin = "round";
  for (const stroke of strokes) {
    const { tool, color, size } = stroke;
    ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    ctx.globalAlpha = tool === "marker" ? 0.38 : 1;
    ctx.strokeStyle = ctx.fillStyle = color === INKS[0] ? auto : color;
    ctx.lineWidth = tool === "marker" ? size * 4 : tool === "eraser" ? size * 5 : size;
    (["line", "arrow", "rect", "ellipse"].includes(tool) ? shape : freehand)(ctx, stroke);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

export function exportCanvas(doc, note, scale = 2) {
  const height = note.h - NOTE.head;
  const make = () => {
    const canvas = doc.createElement("canvas");
    canvas.width = note.w * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    return [canvas, ctx];
  };
  const dark = note.paper === "dark";
  const auto = dark ? LIGHT_INK : INKS[0];
  const [ink, inkCtx] = make();
  paint(inkCtx, note.strokes, auto);
  const [out, ctx] = make();
  ctx.fillStyle = PAPERS[note.paper];
  ctx.fillRect(0, 0, note.w, height);
  ctx.fillStyle = dark ? "rgb(255 255 255 / 0.16)" : "rgb(0 0 0 / 0.12)";
  for (let y = SPACING; note.pattern !== "plain" && y < height; y += SPACING) {
    if (note.pattern !== "dots") {
      ctx.fillRect(0, y, note.w, 1);
    }
    for (let x = SPACING; x < note.w; x += SPACING) {
      if (note.pattern === "dots") {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (note.pattern === "grid") {
        ctx.fillRect(x, y - SPACING, 1, SPACING);
      }
    }
  }
  ctx.fillStyle = note.color ?? auto;
  ctx.font = "16px system-ui";
  ctx.textBaseline = "middle";
  wrap(note.text, t => ctx.measureText(t).width, note.w - 28).forEach((line, i) => ctx.fillText(line, 14, 10 + SPACING * (i + 0.5)));
  ctx.drawImage(ink, 0, 0, note.w, height);
  return out;
}
