import { far, heading, lengthOf, off, resample, smooth, thin } from "./smooth.mjs";

const TAU = Math.PI * 2;
const MIN_SHAPE = 26;
const SAMPLES = 96;
const REACH = 3;

const middle = ([x1, y1], [x2, y2]) => [(x1 + x2) / 2, (y1 + y2) / 2];
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const settle = (angle, step, slack) => {
  const near = Math.round(angle / step) * step;
  return Math.abs(angle - near) < slack ? near : angle;
};

const miss = (points, line) => mean(points.map(p => Math.min(...line.slice(1).map((q, i) => off(p, line[i], q)))));

const sharp = corners => corners.flatMap((p, i) => (i && i < corners.length - 1 ? [p, p] : [p]));
const loop = corners => sharp([middle(corners.at(-1), corners[0]), ...corners, middle(corners.at(-1), corners[0])]);

function straight(a, b) {
  const [x, y] = middle(a, b);
  const angle = settle(heading(a, b), Math.PI / 2, 0.1);
  const [dx, dy] = [(Math.cos(angle) * far(a, b)) / 2, (Math.sin(angle) * far(a, b)) / 2];
  return [[x - dx, y - dy], [x + dx, y + dy]];
}

function moments(points) {
  const [ox, oy] = points[0];
  let [area, sx, sy, xx, yy, xy] = [0, 0, 0, 0, 0, 0];
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    const [x1, y1, x2, y2] = [ax - ox, ay - oy, bx - ox, by - oy];
    const c = x1 * y2 - x2 * y1;
    area += c / 2;
    sx += (c * (x1 + x2)) / 6;
    sy += (c * (y1 + y2)) / 6;
    xx += (c * (x1 * x1 + x1 * x2 + x2 * x2)) / 12;
    yy += (c * (y1 * y1 + y1 * y2 + y2 * y2)) / 12;
    xy += (c * (x1 * y2 + 2 * x1 * y1 + 2 * x2 * y2 + x2 * y1)) / 24;
  });
  const [cx, cy] = [sx / area, sy / area];
  return { x: cx + ox, y: cy + oy, xx: xx / area - cx * cx, yy: yy / area - cy * cy, xy: xy / area - cx * cy };
}

function oval(points) {
  const { x, y, xx, yy, xy } = moments(points);
  const spread = Math.hypot((xx - yy) / 2, xy);
  const [a, b] = [2 * Math.sqrt((xx + yy) / 2 + spread), 2 * Math.sqrt(Math.max(0, (xx + yy) / 2 - spread))];
  const angle = Math.atan2(2 * xy, xx - yy) / 2;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const wrong = Math.sqrt(mean(points.map(([px, py]) => (Math.hypot(((px - x) * cos + (py - y) * sin) / a, ((py - y) * cos - (px - x) * sin) / b) - 1) ** 2)));
  return { x, y, a, b, angle, wrong: b > 0 ? wrong : Infinity };
}

function drawOval({ x, y, a, b, angle }) {
  const round = b / a > 0.82;
  const [rx, ry] = round ? [(a + b) / 2, (a + b) / 2] : [a, b];
  const tilt = round ? 0 : settle(angle, Math.PI / 2, 0.26);
  return Array.from({ length: 73 }, (_, i) => {
    const [u, v] = [rx * Math.cos((i / 72) * TAU), ry * Math.sin((i / 72) * TAU)];
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)];
  });
}

function cornersOf(points, size) {
  const { x, y } = moments(points);
  const start = points.reduce((best, p, i) => (far(p, [x, y]) > far(points[best], [x, y]) ? i : best), 0);
  const ring = [...points.slice(start), ...points.slice(0, start + 1)];
  let corners = thin(ring, size * 0.05).slice(0, -1).map(i => ring[i]);
  for (let i = 0; corners.length > 3 && i < corners.length; ) {
    const [before, after] = [corners.at(i - 1), corners[(i + 1) % corners.length]];
    if (far(corners[i], after) < size * 0.14) {
      const joined = middle(corners[i], after);
      corners = corners.flatMap((p, n) => (n === i ? [joined] : n === (i + 1) % corners.length ? [] : [p]));
      i = 0;
    } else if (turn(heading(before, corners[i]), heading(corners[i], after)) < 0.45) {
      corners.splice(i, 1);
      i = 0;
    } else {
      i++;
    }
  }
  return corners;
}

function box(corners) {
  const edges = corners.map((p, i) => [p, corners[(i + 1) % 4]]);
  const square = edges.every(([, b], i) => Math.abs(turn(heading(...edges[i]), heading(...edges[(i + 1) % 4])) - Math.PI / 2) < 0.42 && b);
  if (!square) {
    return null;
  }
  const sum = edges.reduce(([c, s], e) => [c + Math.cos(4 * heading(...e)) * far(...e), s + Math.sin(4 * heading(...e)) * far(...e)], [0, 0]);
  const tilt = settle(Math.atan2(sum[1], sum[0]) / 4, Math.PI / 2, 0.21);
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const [x, y] = [mean(corners.map(p => p[0])), mean(corners.map(p => p[1]))];
  let w = mean(corners.map(p => Math.abs((p[0] - x) * cos + (p[1] - y) * sin)));
  let h = mean(corners.map(p => Math.abs((p[1] - y) * cos - (p[0] - x) * sin)));
  if (Math.min(w, h) / Math.max(w, h) > 0.86) {
    w = h = (w + h) / 2;
  }
  return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [x + u * cos - v * sin, y + u * sin + v * cos]);
}

function level(corners) {
  const out = corners.map(p => [...p]);
  out.forEach((p, i) => {
    const next = out[(i + 1) % out.length];
    for (const axis of [0, 1]) {
      if (Math.abs(p[axis] - next[axis]) < far(p, next) * 0.14) {
        p[axis] = next[axis] = (p[axis] + next[axis]) / 2;
      }
    }
  });
  return out;
}

function closed(points, size) {
  const ring = oval(points);
  const corners = cornersOf(points, size);
  const edges = miss(points, [...corners, corners[0]]) / size;
  const round = (ring.wrong * Math.sqrt(ring.a * ring.b)) / size;
  const fits = corners.length === 3 || corners.length === 4;
  if (fits && edges < 0.035 && edges < round) {
    return loop((corners.length === 4 && box(corners)) || level(corners));
  }
  if (ring.wrong < 0.1 && lengthOf(points) < 1.3 * Math.PI * (ring.a + ring.b)) {
    return drawOval(ring);
  }
  return corners.length > 4 && corners.length < 13 && edges < 0.012 ? loop(corners) : null;
}

function arrow([a, tip, left, back, right, more]) {
  const size = far(a, tip ?? a);
  const head = [left, right].map(p => p && far(p, tip) / size);
  if (more || !right || far(tip, back) > size * 0.15 || head.some(h => h > 0.6 || h < 0.06)) {
    return null;
  }
  const [from, to] = straight(a, tip);
  const angle = heading(from, to);
  const reach = (size * (head[0] + head[1])) / 2;
  const [one, two] = [left, right].map(p => turn(heading(tip, p), angle + Math.PI));
  const open = Math.max(0.4, Math.min(0.8, (one + two) / 2));
  const wing = side => [to[0] - reach * Math.cos(angle + side), to[1] - reach * Math.sin(angle + side)];
  return one < 1.3 && two < 1.3 ? sharp([from, to, wing(open), to, wing(-open)]) : null;
}

function crisp(even, i, [before, corner, after]) {
  const whole = turn(heading(before, corner), heading(corner, after));
  const near = turn(heading(even[Math.max(0, i - REACH)], even[i]), heading(even[i], even[Math.min(SAMPLES - 1, i + REACH)]));
  return whole > 0.45 && near > whole * 0.72;
}

function shape(points, scale) {
  const [xs, ys] = [points.map(p => p[0]), points.map(p => p[1])];
  const size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (size < MIN_SHAPE * scale) {
    return null;
  }
  const [a, b] = [points[0], points.at(-1)];
  const even = resample(points, SAMPLES).map(([x, y]) => [x, y]);
  if (lengthOf(points) < far(a, b) * 1.15 && Math.max(...even.map(p => off(p, a, b))) < far(a, b) * 0.045) {
    return straight(a, b);
  }
  if (far(a, b) < size * 0.24 && lengthOf(points) > size * 1.8) {
    return closed(even, size);
  }
  const pointed = arrow(thin(even, size * 0.05).map(i => even[i]));
  if (pointed) {
    return pointed;
  }
  const at = thin(even, size * 0.03);
  const corners = at.map(i => even[i]);
  return corners.length < 9 && miss(even, corners) < size * 0.014 && at.slice(1, -1).every((i, n) => crisp(even, i, corners.slice(n, n + 3))) ? sharp(corners) : null;
}

export function neat(stroke, scale = 1) {
  if ((stroke.tool !== "pen" && stroke.tool !== "marker") || stroke.points.length < 3) {
    return stroke;
  }
  const found = shape(stroke.points, scale)?.map(([x, y]) => [x, y, 0.5]) ?? smooth(stroke.points, scale);
  return { ...stroke, points: found.map(point => point.map(v => Math.round(v * 10) / 10)) };
}
