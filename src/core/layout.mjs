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

const NOTE_GAP = 60;

function grid(items) {
  const cols = Math.ceil(Math.sqrt(items.length));
  const w = Math.max(...items.map(i => i.w));
  const h = Math.max(...items.map(i => i.h));
  return items.map((it, i) => ({
    id: it.id,
    x: (i % cols) * (w + GAP),
    y: Math.floor(i / cols) * (h + GAP),
    w: it.w,
    h: it.h,
  }));
}

function pack(members) {
  const pages = grid(members.filter(m => m.kind !== "note"));
  const box = bounds(pages);
  const notes = members.filter(m => m.kind === "note");
  const width = Math.max(box?.w ?? 0, Math.sqrt(notes.reduce((sum, n) => sum + (n.w + NOTE_GAP) * (n.h + NOTE_GAP), 0)) * 1.4);
  let x = 0;
  let y = box ? box.h + NOTE_GAP * 2 : 0;
  let shelf = 0;
  const placed = notes.map(({ id, w, h }) => {
    if (x > 0 && x + w > width) {
      x = 0;
      y += shelf + NOTE_GAP;
      shelf = 0;
    }
    const cell = { id, x, y, w, h };
    x += w + NOTE_GAP;
    shelf = Math.max(shelf, h);
    return cell;
  });
  return [...pages, ...placed];
}

export function tidy(items, aspect = 1.6) {
  if (!items.length) {
    return [];
  }
  const clusters = new Map();
  const reading = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const it of reading) {
    const key = it.group ?? "";
    if (!clusters.has(key)) {
      clusters.set(key, []);
    }
    clusters.get(key).push(it);
  }
  const blocks = [...clusters].map(([key, members]) => {
    const cells = pack(members);
    const box = key === "" ? bounds(cells) : groupRect(cells);
    return { cells, box };
  });
  const area = blocks.reduce((sum, b) => sum + (b.box.w + GAP) * (b.box.h + GAP), 0);
  const limit = Math.max(Math.sqrt(area * aspect), ...blocks.map(b => b.box.w));
  let x = 0;
  let y = 0;
  let shelf = 0;
  return blocks.flatMap(({ cells, box }) => {
    if (x > 0 && x + box.w > limit) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    const dx = x - box.x;
    const dy = y - box.y;
    x += box.w + GAP;
    shelf = Math.max(shelf, box.h);
    return cells.map(c => ({ ...c, x: c.x + dx, y: c.y + dy }));
  });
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
