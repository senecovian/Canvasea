export const createModel = () => ({
  cards: new Map(),
  under: new Map(),
  selection: new Set(),
  camera: { x: 0, y: 0, k: 1 },
  z: 0,
});

export function raise(model, id) {
  const card = model.cards.get(id);
  if (card && card.z !== model.z) {
    card.z = ++model.z;
  }
}

export function select(model, ids, additive = false) {
  if (!additive) {
    model.selection.clear();
  }
  for (const id of ids) {
    model.selection.add(id);
  }
}

export function toggle(model, id) {
  if (!model.selection.delete(id)) {
    model.selection.add(id);
  }
}
