import { createModel } from "./core/model.mjs";
import { CARD, freeSlot, groupRect } from "./core/layout.mjs";
import { createTabs } from "./bridge/tabs.mjs";
import { loadRect, saveCamera, saveRect } from "./bridge/persist.mjs";
import { snapshot } from "./bridge/snapshot.mjs";
import { createStage } from "./view/stage.mjs";
import { createCard } from "./view/card.mjs";
import { createGroup } from "./view/group.mjs";
import { createTransition } from "./transition.mjs";
import { createCommands } from "./commands.mjs";
import { attachPointer } from "./input/pointer.mjs";
import { attachWheel } from "./input/wheel.mjs";
import { attachKeys } from "./input/keys.mjs";

export function createApp(win) {
  const doc = win.document;
  const app = {
    win,
    state: "closed",
    guard: false,
    model: createModel(),
    tabs: createTabs(win),
    stage: createStage(doc, win.gBrowser.tabbox),
    cards: new Map(),
    groups: new Map(),
  };
  const { model, tabs, stage } = app;
  let frame = 0;
  let cameraTimer = 0;
  let anchor = null;

  const defaultSize = () => {
    const { w, h } = stage.size();
    return { w: CARD.w, h: Math.round(CARD.head + CARD.w * (w ? h / w : 0.62)) };
  };

  const frames = () =>
    tabs
      .groups()
      .map(g => groupRect(g.members.map(id => model.cards.get(id)).filter(Boolean)))
      .filter(Boolean);

  const spawn = ({ id, tab }) => {
    const origin = model.cards.get(tab.openerTab ? tabs.idOf(tab.openerTab) : anchor) ?? { x: 0, y: 0 };
    const rect = loadRect(tab) ?? freeSlot([...model.cards.values(), ...frames()], origin, app.spawnAt ?? defaultSize());
    if (app.spawnAt) {
      Object.assign(rect, app.spawnAt);
      app.spawnAt = null;
    }
    model.cards.set(id, { ...rect, z: ++model.z });
    saveRect(tab, rect);
  };

  app.renderGroups = () => {
    const seen = new Set();
    for (const group of tabs.groups()) {
      const rect = groupRect(group.members.map(id => model.cards.get(id)).filter(Boolean));
      if (!rect) {
        continue;
      }
      let view = app.groups.get(group.id);
      if (!view) {
        view = createGroup(doc, group.id);
        app.groups.set(group.id, view);
        stage.groups.append(view.el);
      }
      view.setRect(rect);
      view.setInfo(group);
      seen.add(group.id);
    }
    for (const [id, view] of app.groups) {
      if (!seen.has(id)) {
        view.el.remove();
        app.groups.delete(id);
      }
    }
  };

  app.render = () => {
    win.cancelAnimationFrame(frame);
    frame = 0;
    const list = tabs.list();
    const seen = new Set(list.map(i => i.id));
    for (const [id, view] of app.cards) {
      if (!seen.has(id)) {
        view.el.classList.add("cv-out");
        win.setTimeout(() => view.el.remove(), 220);
        app.cards.delete(id);
        model.cards.delete(id);
        model.selection.delete(id);
      }
    }
    for (const info of list) {
      if (!model.cards.has(info.id)) {
        spawn(info);
      }
      let view = app.cards.get(info.id);
      if (!view) {
        view = createCard(doc, info.id);
        app.cards.set(info.id, view);
        stage.cards.append(view.el);
        if (app.state === "open") {
          app.refresh(info.id);
        }
      }
      view.setRect(model.cards.get(info.id));
      view.setInfo({ ...info, selected: model.selection.has(info.id) });
      if (info.current) {
        anchor = info.id;
      }
    }
    app.renderGroups();
    stage.hud.setSelection(
      model.selection.size,
      list.some(i => i.group && model.selection.has(i.id))
    );
  };

  app.schedule = () => {
    frame ||= win.requestAnimationFrame(app.render);
  };

  app.refresh = async (id, width) => {
    const view = app.cards.get(id);
    const tab = tabs.get(id);
    const card = model.cards.get(id);
    if (!view || !tab || !card) {
      return;
    }
    const url = tab.linkedBrowser.currentURI?.spec ?? "";
    if (await snapshot(win, tab, view.shot, width ?? card.w * Math.max(1, Math.min(model.camera.k, 1.5)))) {
      view.markShot(url);
    }
  };

  app.save = ids => {
    for (const id of ids) {
      const tab = tabs.get(id);
      if (tab) {
        saveRect(tab, model.cards.get(id));
      }
    }
  };

  app.setCamera = camera => {
    model.camera = camera;
    stage.setCamera(camera);
  };

  app.saveCameraSoon = () => {
    win.clearTimeout(cameraTimer);
    cameraTimer = win.setTimeout(() => {
      if (app.state === "open") {
        saveCamera(win, model.camera);
      }
    }, 400);
  };

  app.transition = createTransition(app);
  app.commands = createCommands(app);
  app.toggle = () =>
    app.state === "open" || app.state === "opening" ? app.transition.close(tabs.selectedId()) : app.transition.open();

  const enter = () => {
    if ((app.state === "open" || app.state === "opening") && !app.guard) {
      app.transition.close(tabs.selectedId());
    }
  };

  tabs.subscribe({
    change(event, idOf) {
      app.schedule();
      const changed = event.detail?.changed;
      if (event.type === "TabAttrModified" && app.state === "open" && changed?.some(c => c === "busy" || c === "label")) {
        const id = idOf(event.target);
        win.setTimeout(() => app.refresh(id), 350);
      }
    },
    select(event) {
      app.render();
      if (!event.detail?.previousTab?.closing) {
        enter();
      }
    },
    restoring(id) {
      model.cards.delete(id);
      app.schedule();
    },
  });
  win.gBrowser.tabpanels.addEventListener(
    "focus",
    e => {
      if (e.target === win.gBrowser.selectedBrowser) {
        enter();
      }
    },
    true
  );

  attachPointer(app);
  attachWheel(app);
  attachKeys(app);
  app.render();
  return app;
}
