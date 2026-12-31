import { contains } from "../core/geometry.mjs";
import { follow, groupRect, makeRoom, refit, settle } from "../core/layout.mjs";
import { moveStroke, strokeRect } from "../core/strokes.mjs";

const copy = ({ x, y, w, h }) => ({ x, y, w, h });

export function createItems(app) {
  const { model, tabs, notes } = app;

  const frames = () =>
    tabs
      .groups()
      .map(({ id, members }) => ({ id, rect: groupRect(members.map(m => model.cards.get(m)).filter(Boolean)) }))
      .filter(f => f.rect);

  const inside = (list, rect) => list.find(f => contains(f.rect, rect.x, rect.y) && contains(f.rect, rect.x + rect.w, rect.y + rect.h))?.id ?? null;

  const items = {
    frames,
    rect: id => model.cards.get(id) ?? notes.get(id) ?? (notes.stroke(id) ? strokeRect(notes.stroke(id)) : null),
    all() {
      const list = frames();
      const groupOf = new Map(tabs.groups().flatMap(g => g.members.map(id => [id, g.id])));
      const other = kind => (item, rect) => ({ id: item.id, kind, rect, group: inside(list, rect) });
      return [
        ...[...model.cards].map(([id, card]) => ({ id, kind: "page", rect: card, group: groupOf.get(id) ?? null })),
        ...notes.all().map(note => other("note")(note, note)),
        ...notes.strokes().filter(s => s.tool !== "eraser").map(s => other("ink")(s, strokeRect(s))),
      ];
    },
    obstacles: () => [...model.cards.values(), ...app.ghosts.rects(), ...frames().map(f => f.rect), ...notes.all(), ...notes.strokes().filter(s => s.tool !== "eraser").map(strokeRect)],
    inGroup: groupId => items.all().filter(i => i.group === groupId).map(i => i.id),
    mover(ids) {
      const boxes = ids.map(id => model.cards.get(id) ?? notes.get(id)).filter(Boolean).map(item => [item, item.x, item.y]);
      const inks = new Map(ids.map(id => [id, notes.stroke(id)]).filter(([, s]) => s));
      return (dx, dy) => {
        for (const [item, x, y] of boxes) {
          item.x = x + dx;
          item.y = y + dy;
        }
        if (inks.size) {
          notes.setStrokes(notes.strokes().map(s => (inks.has(s.id) ? moveStroke(inks.get(s.id), dx, dy) : s)));
        }
      };
    },
    save(ids) {
      app.save(ids.filter(id => model.cards.has(id)));
      notes.touch();
    },
    separate(ids) {
      return ids.filter(id => {
        const card = model.cards.get(id);
        if (!card) {
          return false;
        }
        const spot = settle(card, [...model.cards.values()].filter(other => other !== card));
        const moved = spot.x !== card.x || spot.y !== card.y;
        Object.assign(card, spot);
        return moved;
      });
    },
    makeRoom(ids) {
      const fixed = ids.map(id => model.cards.get(id)).filter(Boolean);
      if (!fixed.length) {
        return [];
      }
      const others = [...model.cards].filter(([id]) => !ids.includes(id)).map(([id, card]) => ({ id, ...copy(card) }));
      const moves = makeRoom(fixed, others);
      const ride = (id, r) => {
        const on = ids.includes(id) ? null : moves.find(({ before }) => contains(before, r.x + r.w / 2, r.y + r.h / 2));
        return on ? [on.after.x - on.before.x, on.after.y - on.before.y] : [0, 0];
      };
      for (const note of notes.all()) {
        const [dx, dy] = ride(note.id, note);
        note.x += dx;
        note.y += dy;
      }
      if (moves.length && notes.strokes().length) {
        notes.setStrokes(notes.strokes().map(s => {
          const [dx, dy] = ride(s.id, strokeRect(s));
          return dx || dy ? moveStroke(s, dx, dy) : s;
        }));
      }
      for (const { after: { id, x, y } } of moves) {
        Object.assign(model.cards.get(id), { x, y });
      }
      return moves.map(({ after }) => after.id);
    },
    arrange(positions) {
      const before = new Map([...model.cards].map(([id, card]) => [id, copy(card)]));
      for (const { id, x, y } of positions) {
        Object.assign(model.cards.get(id) ?? notes.get(id), { x, y });
      }
      items.trail(before, false);
      items.save(positions.map(p => p.id));
    },
    trail(before, withNotes) {
      const moves = [...before].filter(([id]) => model.cards.has(id)).map(([id, rect]) => ({ before: rect, after: copy(model.cards.get(id)) }));
      if (moves.every(({ before: a, after: b }) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h)) {
        return;
      }
      for (const note of withNotes ? notes.all() : []) {
        const { dx, dy } = follow(note, moves);
        note.x += dx;
        note.y += dy;
      }
      if (notes.strokes().length) {
        notes.setStrokes(
          notes.strokes().map(s => {
            const { dx, dy } = follow(strokeRect(s), moves);
            return dx || dy ? moveStroke(s, dx, dy) : s;
          })
        );
      }
      notes.touch();
    },
    refit(size) {
      const before = new Map([...model.cards].map(([id, card]) => [id, copy(card)]));
      if (!refit([...model.cards.values()], size)) {
        return false;
      }
      items.separate([...model.cards.keys()]);
      items.trail(before, true);
      app.save([...model.cards.keys()]);
      app.history.clear();
      return true;
    },
  };
  return items;
}
