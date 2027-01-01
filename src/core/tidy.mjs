import { bounds } from "./geometry.mjs";
import { GAP, groupRect, ROOM } from "./layout.mjs";

const NOTE_GAP = 60;
const WIDE = { x: GAP, y: GAP };
const NOTES = { x: NOTE_GAP, y: NOTE_GAP };

export const WAYS = [
  ["grid", "Grid"],
  ["tiles", "Tiles, close together"],
  ["row", "Line, side by side"],
  ["column", "Line, top to bottom"],
  ["links", "By links, each page after the one it came from"],
  ["sites", "By site, one column each"],
];

const square = (rects, gap, aspect) => Math.max(Math.sqrt(rects.reduce((sum, r) => sum + (r.w + gap.x) * (r.h + gap.y), 0) * aspect), ...rects.map(r => r.w));

function flow(rects, limit, gap) {
  let x = 0;
  let y = 0;
  let shelf = 0;
  return rects.map(({ w, h }) => {
    if (x > 0 && x + w > limit) {
      x = 0;
      y += shelf + gap.y;
      shelf = 0;
    }
    const spot = { x, y };
    x += w + gap.x;
    shelf = Math.max(shelf, h);
    return spot;
  });
}

const line = (items, limit, gap) => flow(items, limit, gap).map((spot, i) => ({ id: items[i].id, ...spot, w: items[i].w, h: items[i].h }));

function join(blocks, limit, gap) {
  const boxes = blocks.map(b => b.box);
  return flow(boxes, limit, gap).flatMap((spot, i) => blocks[i].cells.map(c => ({ ...c, x: c.x + spot.x - boxes[i].x, y: c.y + spot.y - boxes[i].y })));
}

const block = cells => ({ cells, box: bounds(cells) });

function gather(items, keyOf) {
  const found = new Map();
  for (const item of items) {
    const key = keyOf(item);
    found.set(key, [...(found.get(key) ?? []), item]);
  }
  return [...found];
}

function grid(items) {
  const cols = Math.ceil(Math.sqrt(items.length));
  const w = Math.max(...items.map(i => i.w));
  const h = Math.max(...items.map(i => i.h));
  return items.map((it, i) => ({ id: it.id, x: (i % cols) * (w + GAP), y: Math.floor(i / cols) * (h + GAP), w: it.w, h: it.h }));
}

function links(items, aspect) {
  const known = new Set(items.map(i => i.uid).filter(Boolean));
  const children = new Map(gather(items.filter(i => known.has(i.from)), i => i.from));
  const seen = new Set();
  const tree = item => {
    seen.add(item);
    const below = (children.get(item.uid) ?? []).filter(i => !seen.has(i)).map(tree);
    const own = { id: item.id, x: 0, y: 0, w: item.w, h: item.h };
    if (!below.length) {
      return block([own]);
    }
    const cells = join(below, 0, WIDE);
    const { h } = bounds(cells);
    const top = Math.max(0, (item.h - h) / 2);
    own.y = Math.max(0, (h - item.h) / 2);
    return block([own, ...cells.map(c => ({ ...c, x: c.x + item.w + GAP, y: c.y + top }))]);
  };
  const trees = [...items.filter(i => !known.has(i.from)), ...items].flatMap(i => (seen.has(i) ? [] : [tree(i)]));
  return join(trees, square(trees.map(t => t.box), WIDE, aspect), WIDE);
}

const PAGES = {
  grid,
  tiles: (items, aspect) => line(items, square(items, ROOM, aspect), ROOM),
  row: items => line(items, Infinity, WIDE),
  column: items => line(items, 0, WIDE),
  links,
  sites: items => join(gather(items, i => i.site ?? "").map(([, same]) => block(line(same, 0, WIDE))), Infinity, WIDE),
};

function pack(members, way, aspect) {
  const sheets = members.filter(m => m.kind !== "note");
  const pages = sheets.length ? PAGES[way](sheets, aspect) : [];
  const box = bounds(pages);
  const notes = members.filter(m => m.kind === "note");
  const width = Math.max(box?.w ?? 0, Math.sqrt(notes.reduce((sum, n) => sum + (n.w + NOTE_GAP) * (n.h + NOTE_GAP), 0)) * 1.4);
  const top = box ? box.h + NOTE_GAP * 2 : 0;
  return [...pages, ...line(notes, width, NOTES).map(n => ({ ...n, y: n.y + top }))];
}

export function tidy(items, aspect = 1.6, way = "grid") {
  if (!items.length) {
    return [];
  }
  const reading = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const blocks = gather(reading, i => i.group ?? "").map(([key, members]) => {
    const cells = pack(members, way, aspect);
    return { cells, box: key === "" ? bounds(cells) : groupRect(cells) };
  });
  const limits = { row: Infinity, column: 0 };
  return join(blocks, limits[way] ?? square(blocks.map(b => b.box), WIDE, aspect), WIDE);
}
