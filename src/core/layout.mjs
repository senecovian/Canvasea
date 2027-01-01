import { bounds, contains, intersects } from "./geometry.mjs";

export const CARD = { w: 1280, h: 800, minW: 320, minH: 240 };
export const GAP = 200;
export const GROUP = { pad: 72, head: 260 };

export function groupRect(rects) {
  const b = bounds(rects);
  return b && {
    x: b.x - GROUP.pad,
    y: b.y - GROUP.head,
    w: b.w + GROUP.pad * 2,
    h: b.h + GROUP.head + GROUP.pad,
  };
}

export const ROOM = { x: 80, y: 160 };

const crowds = (x, y, rect, o) => x < o.x + o.w + ROOM.x && o.x < x + rect.w + ROOM.x && y < o.y + o.h + ROOM.y && o.y < y + rect.h + ROOM.y;

export function settle(rect, others) {
  const hits = (x, y) => others.some(o => crowds(x, y, rect, o));
  if (!hits(rect.x, rect.y)) {
    return { x: rect.x, y: rect.y };
  }
  const xs = others.flatMap(o => [o.x - ROOM.x - rect.w, o.x + o.w + ROOM.x]).concat(rect.x);
  const ys = others.flatMap(o => [o.y - ROOM.y - rect.h, o.y + o.h + ROOM.y]).concat(rect.y);
  let best = null;
  let reach = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const d = Math.hypot(x - rect.x, y - rect.y);
      if (d < reach && !hits(x, y)) {
        best = { x, y };
        reach = d;
      }
    }
  }
  return best;
}

export function makeRoom(fixed, others) {
  const b = bounds(fixed);
  const away = o => Math.hypot(o.x + o.w / 2 - b.x - b.w / 2, o.y + o.h / 2 - b.y - b.h / 2);
  const placed = [...fixed];
  const pushing = [...fixed];
  const moves = [];
  for (const rect of [...others].sort((p, q) => away(p) - away(q))) {
    if (!pushing.some(o => crowds(rect.x, rect.y, rect, o))) {
      placed.push(rect);
      continue;
    }
    const after = { ...rect, ...settle(rect, placed) };
    placed.push(after);
    pushing.push(after);
    moves.push({ before: rect, after });
  }
  return moves;
}

export function freeSlot(rects, origin, size = CARD) {
  const stepX = size.w + GAP;
  const stepY = size.h + GAP;
  const hits = r => rects.some(o => intersects(r, { x: o.x - GAP / 2, y: o.y - GAP / 2, w: o.w + GAP, h: o.h + GAP }));
  for (let ring = 0; ring < 50; ring++) {
    for (let row = 0; row <= ring; row++) {
      for (let col = 0; col <= ring; col++) {
        if (Math.max(row, col) !== ring) {
          continue;
        }
        const r = { x: origin.x + col * stepX, y: origin.y + row * stepY, w: size.w, h: size.h };
        if (!hits(r)) {
          return r;
        }
      }
    }
  }
  return { x: origin.x, y: origin.y, w: size.w, h: size.h };
}

export function dropTarget(card, groups) {
  const cx = card.x + card.w / 2;
  const cy = card.y + card.h / 2;
  return groups.find(g => g.rect && contains(g.rect, cx, cy))?.id ?? null;
}

export function refit(cards, size) {
  const ref = cards.find(c => c.fit);
  if (!ref || (ref.w === size.w && ref.h === size.h)) {
    return false;
  }
  const sx = (size.w + GAP) / (ref.w + GAP);
  const sy = (size.h + GAP) / (ref.h + GAP);
  for (const c of cards) {
    c.x *= sx;
    c.y *= sy;
    if (c.fit) {
      c.w = size.w;
      c.h = size.h;
    }
  }
  return true;
}

const gap = (lo, hi, v) => Math.max(lo - v, 0, v - hi);

const shift = (before, after, start, size, v) =>
  v >= before[start] + before[size] ? after[start] + after[size] - before[start] - before[size] : after[start] - before[start];

export function follow(rect, moves) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const away = ({ before: b }) => Math.hypot(gap(b.x, b.x + b.w, cx), gap(b.y, b.y + b.h, cy));
  const [nearest] = [...moves].sort((a, b) => away(a) - away(b));
  if (!nearest) {
    return { dx: 0, dy: 0 };
  }
  const { before, after } = nearest;
  return { dx: shift(before, after, "x", "w", cx), dy: shift(before, after, "y", "h", cy) };
}
