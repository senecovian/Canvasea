import { lostNotes, takeLostNotes } from "../bridge/boards.mjs";
import { checkUpdate, restart, updateText } from "../bridge/update.mjs";
import { intersects, toWorld } from "../core/geometry.mjs";
import { freeSlot, groupRect, tidy } from "../core/layout.mjs";
import { select } from "../core/model.mjs";
import { FOCUS_K, LABEL_PX, pageZoom, stepZoom, viewport } from "../core/view.mjs";
import { createEdit } from "./edit.mjs";

const ARM_MS = 4000;
const WHY_MAX = 140;

export function createCommands(app) {
  const { win, model, tabs, panels, stage, items, history } = app;
  const edit = createEdit(app);
  let armed = 0;

  const disarm = () => {
    win.clearTimeout(armed);
    armed = 0;
    stage.hud.setCloseAll(0);
  };

  const place = positions => {
    history.run(() => items.arrange(positions));
    app.render();
  };

  const arrangeable = list => list.filter(i => i.kind !== "ink").map(({ id, kind, rect: { x, y, w, h }, group }) => ({ id, kind, x, y, w, h, group }));

  const turn = by => {
    const ids = tabs.list().map(i => i.id);
    return app.camera.focus(ids.at((ids.indexOf(tabs.selectedId()) + by) % ids.length));
  };

  const commands = {
    ...edit,
    newTab(point) {
      if (point) {
        const { x, y } = toWorld(model.camera, point.x, point.y);
        const size = app.defaultSize();
        app.spawnAt = { x: x - size.w / 2, y: y - size.h / 2, ...size };
      }
      tabs.open();
    },
    newNote(point) {
      const id = app.notes.create({ point });
      app.paint.type();
      app.notes.focus(id);
    },
    draw: () => app.paint.setDrawing(!app.paint.drawing),
    undo: () => history.undo(),
    redo: () => history.redo(),
    reopenTab: () => tabs.reopen(tabs.closedIds().slice(0, 1)),
    async why(id = [...model.selection].find(i => model.cards.has(i)) ?? tabs.selectedId()) {
      const card = model.cards.get(id);
      if (card.w * model.camera.k < LABEL_PX) {
        await app.camera.focus(id);
      }
      app.cards.get(id)?.editWhy(card.why ?? "", text => {
        if (text !== null) {
          card.why = text.replace(/\s+/g, " ").trim().slice(0, WHY_MAX) || undefined;
          app.save([id]);
        }
        stage.under.focus();
        app.render();
      });
    },
    closable: () => app.list.filter(i => !i.tab.pinned).map(i => i.id),
    closeAll() {
      if (!armed) {
        stage.hud.setCloseAll(commands.closable().length);
        armed = win.setTimeout(disarm, ARM_MS);
        return;
      }
      disarm();
      commands.closeTabs();
    },
    closeTabs() {
      commands.deleteItems(commands.closable());
      app.camera.focus(tabs.selectedId());
    },
    leave: () => app.camera.leave(),
    pageZoom(id, step) {
      const card = model.cards.get(id);
      const tab = tabs.get(id);
      if (!card || !tab) {
        return;
      }
      const now = app.live.has(id) ? tab.linkedBrowser.fullZoom : pageZoom(card.zoom, app.rest);
      card.zoom = step ? stepZoom(now, step) : null;
      panels.reset(tab);
      app.save([id]);
      app.layout();
    },
    enter() {
      const [id] = model.selection;
      if (app.notes.get(id)) {
        app.notes.focus(id);
      } else {
        app.camera.focus(model.cards.has(id) ? id : tabs.selectedId());
      }
    },
    group() {
      const chosen = [...model.selection].filter(id => model.cards.has(id));
      const groupId = tabs.group(chosen);
      if (!groupId) {
        return;
      }
      const all = arrangeable(items.all());
      const mine = all.filter(i => chosen.includes(i.id)).map(i => ({ ...i, group: groupId }));
      const block = tidy(mine);
      const box = groupRect(block);
      const slot = freeSlot(all.filter(i => !chosen.includes(i.id)), groupRect(mine), box);
      place(block.map(p => ({ id: p.id, x: p.x - box.x + slot.x, y: p.y - box.y + slot.y })));
      const { w, h } = stage.size();
      if (!intersects(viewport(model.camera, w, h), slot)) {
        app.camera.show(slot);
      }
    },
    ungroup() {
      for (const i of app.list) {
        if (i.group && model.selection.has(i.id)) {
          tabs.leave(i.id);
        }
      }
      app.render();
    },
    tidy() {
      const { w, h } = stage.size();
      place(tidy(arrangeable(items.all()), w / h));
      app.camera.overview();
    },
    toggle: () => app.camera.toggle(),
    overview: () => app.camera.overview(),
    actual() {
      const zoom = app.settings.zoom / 100;
      const resting = Math.abs(model.camera.k - zoom) < 0.001;
      app.camera.focus(tabs.selectedId(), resting ? (zoom === 1 ? FOCUS_K : 1) : zoom);
    },
    settings: () => stage.show("settings"),
    more: () => app.menu.more(),
    pageList: () => app.menu.pages(),
    previousPage: () => turn(-1),
    nextPage: () => turn(1),
    help: () => stage.show("help"),
    find: () => app.find.open(),
    zoomIn: () => app.camera.zoom(1.25),
    zoomOut: () => app.camera.zoom(0.8),
    selectAll() {
      select(model, items.all().map(i => i.id));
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
    async checkUpdates(source) {
      stage.toast.show("Checking for updates\u2026");
      try {
        const result = await checkUpdate(source, true);
        const ready = result.version && !result.blocked;
        stage.toast.show(updateText(result), ready ? "Restart now" : null, ready ? restart : null);
      } catch (error) {
        console.error(error);
        stage.toast.show("Could not check for updates. Check your connection.", "Try again", () => commands.checkUpdates(source));
      }
    },
    lost: () => lostNotes(),
    bringLost: () => commands.bringNotes(takeLostNotes()),
  };
  return commands;
}
