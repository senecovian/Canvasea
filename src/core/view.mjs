import { clamp, contains, intersects, toWorld } from "./geometry.mjs";

export const FOCUS_K = 0.85;
export const LIVE_LIMIT = 10;
export const LIVE_MIN_PX = 150;
export const INTERACT_K = 0.45;
export const SNAP_K = 0.55;
export const LABEL_PX = 420;

export const HEAD = { rise: 30, h: 26 };
const GRAZE = 4;

export const headBox = box => ({ x: box.x, y: box.y - HEAD.rise, w: box.w, h: HEAD.h });

export const covered = (rect, z, pages) => pages.some(p => p.z > z && intersects(rect, { x: p.x + GRAZE, y: p.y + GRAZE, w: p.w - GRAZE * 2, h: p.h - GRAZE * 2 }));

export function titleSeen(box, z, pages, w, h) {
  if (box.w < 90) {
    return false;
  }
  const x = box.x + (box.w < LABEL_PX ? box.w : Math.min(box.w, 200)) / 2;
  const y = box.w < LABEL_PX ? box.y + box.h / 2 : box.y - HEAD.rise + HEAD.h / 2;
  return x >= 0 && x <= w && y >= 0 && y <= h && !pages.some(p => p.z > z && contains(p, x, y));
}

export const browsing = (k, rest) => k >= rest - 0.001;

export const PAGE_ZOOMS = [0.3, 0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.43, 1.7, 2, 2.4, 3, 4, 5];

export const pageZoom = (chosen, rest) => chosen ?? Math.round(100 / rest) / 100;

export const stepZoom = (value, step) =>
  (step > 0 ? PAGE_ZOOMS.find(z => z > value + 0.005) : PAGE_ZOOMS.findLast(z => z < value - 0.005)) ?? value;

export const project = (cam, r) => ({ x: r.x * cam.k + cam.x, y: r.y * cam.k + cam.y, w: r.w * cam.k, h: r.h * cam.k });

export const centered = (r, vw, vh, k) => ({ k, x: (vw - r.w * k) / 2 - r.x * k, y: (vh - r.h * k) / 2 - r.y * k });

export const focusCamera = (r, vw, vh, k = FOCUS_K) => centered(r, vw, vh, clamp(Math.min(vw / r.w, vh / r.h), 0.1, k));

export const atRest = (k, zoom = FOCUS_K) => [zoom, 1].find(v => Math.abs(k - v) < 0.001) ?? null;

export const restZoom = (k, zoom, last) => atRest(k, zoom) ?? (k < zoom ? zoom : last);

export const viewport = (cam, vw, vh) => ({ ...toWorld(cam, 0, 0), w: vw / cam.k, h: vh / cam.k });

export function stepFactor(k, factor, zoom = FOCUS_K) {
  const next = k * factor;
  const stops = [zoom, 1];
  const stop = factor > 1 ? stops.find(s => s > k * 1.02 && s <= next) : stops.findLast(s => s < k / 1.02 && s >= next);
  return stop ? stop / k : factor;
}

export function snapTarget(cam, cards, point, factor) {
  if (factor <= 1 || cam.k >= 1 || cam.k * factor < SNAP_K) {
    return null;
  }
  const { x, y } = toWorld(cam, point.x, point.y);
  const rise = HEAD.rise / cam.k;
  const [top] = [...cards].filter(([, c]) => contains({ x: c.x, y: c.y - rise, w: c.w, h: c.h + rise }, x, y)).sort((a, b) => b[1].z - a[1].z);
  return top?.[0] ?? null;
}

export function comfortable(cam, r, vw, vh) {
  const s = project(cam, r);
  const seen = Math.max(0, Math.min(vw, s.x + s.w) - Math.max(0, s.x)) * Math.max(0, Math.min(vh, s.y + s.h) - Math.max(0, s.y));
  return cam.k >= INTERACT_K && seen >= 0.6 * Math.min(s.w * s.h, vw * vh);
}

const FURTHER = 0.8;

export const further = (k, from) => k <= from * FURTHER;

export function holds(cam, r, vw, vh) {
  const s = project(cam, r);
  return contains({ x: 0, y: 0, w: vw, h: vh }, s.x + s.w / 2, s.y + s.h / 2);
}

export function liveSet(cam, cards, vw, vh, selected, limit = LIVE_LIMIT) {
  const screen = { ...toWorld(cam, -100, -100), w: (vw + 200) / cam.k, h: (vh + 200) / cam.k };
  const center = toWorld(cam, vw / 2, vh / 2);
  const distance = c => Math.hypot(c.x + c.w / 2 - center.x, c.y + c.h / 2 - center.y);
  const near = [...cards]
    .filter(([id, c]) => id !== selected && c.w * cam.k >= LIVE_MIN_PX && intersects(screen, c))
    .sort((a, b) => distance(a[1]) - distance(b[1]))
    .slice(0, limit - 1)
    .map(([id]) => id);
  return new Set(cards.has(selected) ? [selected, ...near] : near);
}

function linkEnds(a, b) {
  const across = Math.abs(b.x + b.w / 2 - a.x - a.w / 2) / (a.w + b.w) >= Math.abs(b.y + b.h / 2 - a.y - a.h / 2) / (a.h + b.h);
  if (across) {
    const right = b.x > a.x;
    return { across, x1: right ? a.x + a.w : a.x, y1: a.y + a.h / 2, x2: right ? b.x : b.x + b.w, y2: b.y + b.h / 2 };
  }
  const down = b.y > a.y;
  return { across, x1: a.x + a.w / 2, y1: down ? a.y + a.h : a.y, x2: b.x + b.w / 2, y2: down ? b.y : b.y + b.h };
}

export function linkPath(a, b) {
  const { across, x1, y1, x2, y2 } = linkEnds(a, b);
  const mid = across ? (x1 + x2) / 2 : (y1 + y2) / 2;
  return across ? `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
}

export function linkMid(a, b) {
  const { across, x1, y1, x2, y2 } = linkEnds(a, b);
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, gap: across ? Math.abs(x2 - x1) : Infinity };
}
