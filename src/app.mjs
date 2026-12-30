import { createModel, raise } from "./core/model.mjs";
import { CARD, freeSlot, groupRect } from "./core/layout.mjs";
import { browsing, liveSet, project } from "./core/view.mjs";
import { createTabs } from "./bridge/tabs.mjs";
import { createPanels } from "./bridge/panels.mjs";
import { loadRect, saveRect } from "./bridge/persist.mjs";
import { loadSettings } from "./bridge/settings.mjs";
import { snapshot } from "./bridge/snapshot.mjs";
import { createStage } from "./view/stage.mjs";
import { createCard } from "./view/card.mjs";
import { createGroup } from "./view/group.mjs";
import { createCamera } from "./camera.mjs";
import { createCommands } from "./commands.mjs";
import { createHints } from "./hints.mjs";
import { attachPointer } from "./input/pointer.mjs";
import { attachWheel } from "./input/wheel.mjs";
import { attachKeys } from "./input/keys.mjs";
import { attachSettings } from "./input/settings.mjs";
import { attachSync } from "./sync.mjs";

export function createApp(win) {
  const doc = win.document;
  const app = {
    win,
    model: createModel(),
    settings: loadSettings(),
    tabs: createTabs(win),
    panels: createPanels(win),
    stage: createStage(doc, win.gBrowser.tabbox),
    cards: new Map(),
    groups: new Map(),
    live: new Set(),
    list: [],
    quiet: false,
    browsing: true,
    anchor: null,
  };
  const { model, tabs, panels, stage } = app;
  let frame = 0;

  const defaultSize = () => {
    const { w, h } = stage.size();
    return { w: Math.max(CARD.minW, Math.round(w)), h: Math.max(CARD.minH, Math.round(h)) };
  };

  const frames = () =>
    tabs
      .groups()
      .map(g => groupRect(g.members.map(id => model.cards.get(id)).filter(Boolean)))
      .filter(Boolean);

  const spawn = ({ id, tab, opener }) => {
    const parent = model.cards.get(opener);
    const origin = parent ?? model.cards.get(app.anchor) ?? { x: 0, y: 0 };
    const saved = loadRect(tab);
    const stored = saved?.uid ? saved : null;
    const rect = stored ?? freeSlot([...model.cards.values(), ...frames()], origin, app.spawnAt ?? defaultSize());
    if (!stored && app.spawnAt) {
      Object.assign(rect, app.spawnAt);
    }
    app.spawnAt = null;
    rect.fit ??= !stored;
    rect.uid ??= `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    rect.from ??= parent?.uid ?? null;
    model.cards.set(id, { ...rect, z: ++model.z });
    saveRect(tab, rect);
  };

  app.defaultSize = defaultSize;

  app.shoot = async id => {
    const view = app.cards.get(id);
    const tab = tabs.get(id);
    if (!view || !tab) {
      return;
    }
    const url = tab.linkedBrowser.currentURI?.spec ?? "";
    if (await snapshot(win, tab, view.shot, 640)) {
      view.shotUrl = url;
      view.frame.classList.add("cv-has-shot");
    }
  };

  app.layout = () => {
    const { w, h } = stage.size();
    const cam = model.camera;
    app.live = liveSet(cam, model.cards, w, h, tabs.selectedId(), app.settings.live);
    const boxes = new Map();
    for (const [id, view] of app.cards) {
      const card = model.cards.get(id);
      const tab = tabs.get(id);
      if (!card || !tab) {
        continue;
      }
      const box = project(cam, card);
      boxes.set(card.uid, box);
      view.setBox(box, card.z);
      if (app.live.has(id)) {
        panels.show(tab, box, card, cam.k, card.z);
      } else if (panels.park(tab) || view.shotUrl === null) {
        view.shotUrl ??= "";
        app.shoot(id);
      }
    }
    for (const group of tabs.groups()) {
      const rect = groupRect(group.members.map(id => model.cards.get(id)).filter(Boolean));
      if (rect) {
        app.groups.get(group.id)?.setRect(project(cam, rect));
      }
    }
    const linked = app.settings.arrows ? [...model.cards.values()].filter(c => boxes.has(c.from)) : [];
    stage.links.draw(linked.map(c => [boxes.get(c.from), boxes.get(c.uid)]));
  };

  app.render = () => {
    win.cancelAnimationFrame(frame);
    frame = 0;
    app.list = tabs.list();
    const seen = new Set(app.list.map(i => i.id));
    for (const [id, view] of app.cards) {
      if (!seen.has(id)) {
        view.remove();
        app.cards.delete(id);
        model.cards.delete(id);
        model.selection.delete(id);
      }
    }
    for (const info of app.list) {
      if (!model.cards.has(info.id)) {
        spawn(info);
      }
      let view = app.cards.get(info.id);
      if (!view) {
        view = createCard(doc, info.id);
        app.cards.set(info.id, view);
        view.mount(stage.frames, stage.cards);
      }
      view.setInfo({ ...info, selected: model.selection.has(info.id) });
      if (info.current) {
        app.anchor = info.id;
      }
    }
    const groups = tabs.groups().filter(g => g.members.length);
    for (const group of groups) {
      let view = app.groups.get(group.id);
      if (!view) {
        view = createGroup(doc, group.id);
        app.groups.set(group.id, view);
        stage.groups.append(view.el);
      }
      view.setInfo(group);
    }
    for (const [id, view] of app.groups) {
      if (!groups.some(g => g.id === id)) {
        view.el.remove();
        app.groups.delete(id);
      }
    }
    stage.hud.setSelection(model.selection.size, app.list.some(i => i.group && model.selection.has(i.id)));
    app.layout();
    app.hint?.();
  };

  app.schedule = () => {
    frame ||= win.requestAnimationFrame(app.render);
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
    const id = tabs.selectedId();
    app.browsing = browsing(camera.k, model.cards.has(id) ? app.camera.at(id).k : app.settings.zoom / 100);
    stage.setCamera(camera, app.settings.toolbar, app.browsing);
    app.layout();
    app.hint?.();
  };

  app.select = id => {
    raise(model, id);
    app.quiet = true;
    tabs.select(id);
    app.quiet = false;
    app.schedule();
  };

  app.camera = createCamera(app);
  app.commands = createCommands(app);
  attachSync(app);
  attachPointer(app);
  attachWheel(app);
  attachKeys(app);
  attachSettings(app);
  stage.panel.update(app.settings);

  app.render();
  app.hint = createHints(app);
  app.setCamera(app.camera.at(tabs.selectedId()));
  return app;
}
