import { toWorld } from "../core/geometry.mjs";
import { freeSlot, groupRect, tidy } from "../core/layout.mjs";
import { select } from "../core/model.mjs";
import { FOCUS_K, pageZoom, stepZoom } from "../core/view.mjs";

const ARM_MS = 4000;

export function createCommands(app) {
  const { win, model, tabs, panels, stage } = app;
  let armed = 0;

  const disarm = () => {
    win.clearTimeout(armed);
    armed = 0;
    stage.hud.setCloseAll(0);
  };

  const items = () => {
    const groupOf = new Map(tabs.list().map(i => [i.id, i.group]));
    const cards = [...model.cards].map(([id, card]) => ({ id, ...card, group: groupOf.get(id) }));
    return [...cards, ...app.notes.rects().map(({ id, x, y, w, h }) => ({ id, x, y, w, h }))];
  };

  const apply = positions => {
    for (const { id, x, y } of positions) {
      if (model.cards.has(id)) {
        Object.assign(model.cards.get(id), { x, y });
      } else {
        app.notes.move(id, { x, y });
      }
    }
    app.save(positions.map(p => p.id));
    app.notes.drop();
    app.render();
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
    newNote: () => app.notes.create(),
    draw: () => app.paint.setDrawing(!app.paint.drawing),
    closeSelected(ids = [...model.selection]) {
      if (!ids.length) {
        return;
      }
      app.quiet = true;
      const opened = tabs.close(ids);
      app.quiet = false;
      app.render();
      if (opened) {
        app.camera.focus(opened);
      }
    },
    closeAll() {
      const doomed = app.list.filter(i => !i.tab.pinned).map(i => i.id);
      if (!armed) {
        stage.hud.setCloseAll(doomed.length);
        armed = win.setTimeout(disarm, ARM_MS);
        return;
      }
      disarm();
      commands.closeSelected(doomed);
      app.camera.focus(tabs.selectedId());
    },
    pageZoom(id, step) {
      const card = model.cards.get(id);
      const tab = tabs.get(id);
      const now = app.live.has(id) ? tab.linkedBrowser.fullZoom : pageZoom(card.zoom, app.rest);
      card.zoom = step ? stepZoom(now, step) : null;
      panels.reset(tab);
      app.save([id]);
      app.layout();
    },
    enter() {
      const [id] = model.selection;
      app.camera.focus(id ?? tabs.selectedId());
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
      app.camera.overview();
    },
    overview: () => app.camera.overview(),
    actual() {
      const zoom = app.settings.zoom / 100;
      const resting = Math.abs(model.camera.k - zoom) < 0.001;
      app.camera.focus(tabs.selectedId(), resting ? (zoom === 1 ? FOCUS_K : 1) : zoom);
    },
    settings: () => stage.panel.toggle(),
    zoomIn: () => app.camera.zoom(1.25),
    zoomOut: () => app.camera.zoom(0.8),
    selectAll() {
      select(model, model.cards.keys());
      app.render();
    },
    dismiss() {
      if (app.paint.drawing) {
        app.paint.setDrawing(false);
      } else if (model.selection.size) {
        model.selection.clear();
        app.render();
      } else {
        app.camera.focus(tabs.selectedId());
      }
    },
    pan(dx, dy) {
      app.camera.set({ ...model.camera, x: model.camera.x - dx, y: model.camera.y - dy });
    },
  };
  return commands;
}
