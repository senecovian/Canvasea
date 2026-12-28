import { bounds, fit, toWorld, zoomAt } from "./core/geometry.mjs";
import { freeSlot, groupRect, tidy } from "./core/layout.mjs";
import { select } from "./core/model.mjs";

export function createCommands(app) {
  const { model, tabs, stage } = app;

  const items = () => {
    const groupOf = new Map(tabs.list().map(i => [i.id, i.group]));
    return [...model.cards].map(([id, card]) => ({ id, ...card, group: groupOf.get(id) }));
  };

  const apply = positions => {
    stage.settle();
    for (const { id, x, y } of positions) {
      Object.assign(model.cards.get(id), { x, y });
    }
    app.save(positions.map(p => p.id));
    app.render();
  };

  const view = camera => {
    model.home = camera;
    app.transition.move(camera).then(app.saveCameraSoon);
  };

  const zoom = factor => {
    const { w, h } = stage.size();
    view(zoomAt(model.camera, w / 2, h / 2, factor));
  };

  const commands = {
    newTab(point) {
      if (point) {
        const { x, y } = toWorld(model.camera, point.x, point.y);
        const size = model.cards.get(tabs.selectedId());
        app.spawnAt = { x: x - size.w / 2, y: y - size.h / 2, w: size.w, h: size.h };
      }
      tabs.open();
    },
    closeSelected(ids = [...model.selection]) {
      if (!ids.length) {
        return;
      }
      app.guard = true;
      tabs.close(ids);
      app.guard = false;
      stage.settle();
      app.render();
      stage.root.focus();
    },
    enter() {
      const [id] = model.selection;
      app.transition.close(id ?? tabs.selectedId());
    },
    group() {
      const chosen = items().filter(i => model.selection.has(i.id));
      const groupId = tabs.group(chosen.map(i => i.id));
      if (!groupId) {
        return;
      }
      const block = tidy(chosen.map(i => ({ ...i, group: groupId })));
      const box = groupRect(block);
      const others = items().filter(i => !model.selection.has(i.id));
      const slot = freeSlot(others, groupRect(chosen), box);
      apply(block.map(p => ({ id: p.id, x: p.x - box.x + slot.x, y: p.y - box.y + slot.y })));
    },
    ungroup() {
      for (const i of items()) {
        if (i.group && model.selection.has(i.id)) {
          tabs.leave(i.id);
        }
      }
      app.render();
    },
    tidy() {
      const { w, h } = stage.size();
      apply(tidy(items(), w / h));
      commands.fitAll();
    },
    fitAll() {
      const { w, h } = stage.size();
      view(fit(bounds([...model.cards.values()]), w, h, 96, 1));
    },
    zoomIn: () => zoom(1.25),
    zoomOut: () => zoom(0.8),
    actualSize: () => zoom(1 / model.camera.k),
    selectAll() {
      select(model, model.cards.keys());
      app.render();
    },
    clearSelection() {
      model.selection.clear();
      app.render();
    },
    nudge(dx, dy) {
      const ids = [...model.selection];
      if (!ids.length) {
        app.setCamera({ ...model.camera, x: model.camera.x - dx * 4, y: model.camera.y - dy * 4 });
        model.home = model.camera;
        app.saveCameraSoon();
        return;
      }
      apply(ids.map(id => ({ id, x: model.cards.get(id).x + dx, y: model.cards.get(id).y + dy })));
    },
    dismiss() {
      if (model.selection.size) {
        commands.clearSelection();
      } else {
        app.transition.close(tabs.selectedId());
      }
    },
  };
  return commands;
}
