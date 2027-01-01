const LIMIT = 100;
const RECT = ["x", "y", "w", "h", "fit"];

const copy = item => Object.fromEntries(RECT.map(key => [key, item[key]]));
const same = (a, b) => RECT.every(key => a[key] === b[key]);

export function createHistory(app) {
  const { model, notes } = app;
  let past = [];
  let future = [];

  const take = () => ({
    cards: new Map([...model.cards.keys(), ...model.under.keys()].map(id => [id, copy(model.cards.get(app.stacks.frontOf(id)) ?? model.under.get(id))])),
    stacks: app.stacks.shape(),
    notes: new Map(notes.all().map(note => [note.id, { note, ...copy(note) }])),
    ink: notes.strokes(),
  });

  const diff = (a, b) => {
    const cards = [...a.cards].filter(([id, rect]) => b.cards.has(id) && !same(rect, b.cards.get(id))).map(([id, rect]) => [id, rect, b.cards.get(id)]);
    const ids = new Set([...a.notes.keys(), ...b.notes.keys()]);
    const changed = [...ids]
      .map(id => [id, a.notes.get(id) ?? null, b.notes.get(id) ?? null])
      .filter(([, from, to]) => !from || !to || !same(from, to));
    const ink = a.ink === b.ink ? null : [a.ink, b.ink];
    const shared = (list, other) => list.filter(([id]) => other.cards.has(id));
    const now = new Map(b.stacks);
    const stacks = shared(a.stacks, b).some(([id, stack]) => now.get(id) !== stack) ? [shared(a.stacks, b), shared(b.stacks, a)] : null;
    return cards.length || changed.length || ink || stacks ? { cards, notes: changed, ink, stacks } : null;
  };

  const apply = (patch, side) => {
    if (patch.stacks) {
      app.stacks.reshape(patch.stacks[side - 1].filter(([id]) => app.stacks.card(id)));
    }
    for (const entry of patch.cards) {
      const card = model.cards.get(app.stacks.frontOf(entry[0]));
      if (card) {
        Object.assign(card, entry[side]);
      }
    }
    app.save(patch.cards.map(([id]) => app.stacks.frontOf(id)));
    for (const entry of patch.notes) {
      const state = entry[side];
      if (state) {
        const { note, ...rect } = state;
        notes.put(Object.assign(note, rect));
      } else {
        notes.erase([entry[0]]);
      }
    }
    if (patch.ink) {
      notes.setStrokes(patch.ink[side - 1]);
    }
    model.selection.clear();
    app.stage.toast.close();
    app.render();
  };

  const history = {
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    track() {
      const before = take();
      return () => {
        const patch = diff(before, take());
        if (patch) {
          past.push(patch);
          past.splice(0, past.length - LIMIT);
          future = [];
          app.stage.toast.close();
        }
      };
    },
    run(change) {
      const done = history.track();
      const result = change();
      done();
      return result;
    },
    undo() {
      const patch = past.pop();
      if (patch) {
        future.push(patch);
        apply(patch, 1);
      }
    },
    redo() {
      const patch = future.pop();
      if (patch) {
        past.push(patch);
        apply(patch, 2);
      }
    },
    clear() {
      past = [];
      future = [];
    },
  };
  return history;
}
