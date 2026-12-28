import { bounds, contains, intersects } from "./geometry.mjs";

export const CARD = { w: 1280, h: 800, minW: 420, minH: 300 };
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
    const cells = grid(members);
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
