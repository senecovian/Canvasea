export const MIN_K = 0.1;
export const MAX_K = 2.5;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const toWorld = (cam, x, y) => ({ x: (x - cam.x) / cam.k, y: (y - cam.y) / cam.k });

export const toScreen = (cam, x, y) => ({ x: x * cam.k + cam.x, y: y * cam.k + cam.y });

export function zoomAt(cam, sx, sy, factor) {
  const k = clamp(cam.k * factor, MIN_K, MAX_K);
  const r = k / cam.k;
  return { x: sx - (sx - cam.x) * r, y: sy - (sy - cam.y) * r, k };
}

export function bounds(rects) {
  if (!rects.length) {
    return null;
  }
  const x = Math.min(...rects.map(r => r.x));
  const y = Math.min(...rects.map(r => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map(r => r.x + r.w)) - x,
    h: Math.max(...rects.map(r => r.y + r.h)) - y,
  };
}

export function fit(rect, vw, vh, pad = 80, maxK = 1) {
  if (!rect) {
    return { x: vw / 2, y: vh / 2, k: 1 };
  }
  const k = clamp(Math.min((vw - pad * 2) / rect.w, (vh - pad * 2) / rect.h), MIN_K, maxK);
  return { x: (vw - rect.w * k) / 2 - rect.x * k, y: (vh - rect.h * k) / 2 - rect.y * k, k };
}

export function fill(rect, vw, vh) {
  const k = Math.max(vw / rect.w, vh / rect.h);
  return { x: (vw - rect.w * k) / 2 - rect.x * k, y: -rect.y * k, k };
}

export const intersects = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export const contains = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export const spanning = (a, b) => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
});
