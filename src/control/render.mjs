import { intersects } from "../core/geometry.mjs";
import { freeSlot, groupRect, settle } from "../core/layout.mjs";
import { covered, headBox, LABEL_PX, liveSet, pageZoom, project, titleSeen, viewport } from "../core/view.mjs";
import { loadRect, saveRect } from "../bridge/persist.mjs";
import { snapshot } from "../bridge/snapshot.mjs";
import { createCard } from "../view/card.mjs";
import { createGroup } from "../view/group.mjs";

const EDGE = 60;
const SHOT_WAIT_MS = 300;

export function createRender(app) {
  const { win, model, tabs, panels, stage } = app;
  const doc = win.document;
  let frame = 0;
  let area = "";
  let laying = 0;
  let shots = Promise.resolve();

  const calm = async () => {
    do {
      await new Promise(done => win.requestIdleCallback(done, { timeout: SHOT_WAIT_MS }));
      if (app.moving) {
        await new Promise(done => win.setTimeout(done, SHOT_WAIT_MS));
      }
    } while (app.moving);
  };

  const spawn = ({ id, tab, opener }) => {
    const host = app.joining ?? opener;
    const parent = app.stacks.card(opener) ?? app.stacks.card(host);
    const origin = parent ?? model.cards.get(app.anchor) ?? { x: 0, y: 0 };
    const saved = loadRect(tab);
    const stored = saved?.uid && ![...model.cards.values(), ...model.under.values()].some(c => c.uid === saved.uid) ? saved : null;
    const joined = app.stacks.adopt(stored, host);
    const rect = joined ?? stored ?? freeSlot(app.items.obstacles(), origin, app.spawnAt ?? app.defaultSize());
    if (!stored && app.spawnAt) {
      Object.assign(rect, app.spawnAt);
    }
    app.spawnAt = null;
    if (!joined) {
      rect.stack = app.settings.pageTabs ? rect.stack : undefined;
      Object.assign(rect, settle(rect, [...model.cards.values()]));
    }
    rect.fit ??= !stored;
    rect.uid ??= `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    app.ghosts.drop(rect.uid);
    rect.from ??= parent?.uid ?? null;
    rect.via ??= parent ? app.sources.take(opener, Date.now()) : null;
    (joined ? model.under : model.cards).set(id, { ...rect, z: ++model.z });
    saveRect(tab, rect);
  };

  const shoot = async id => {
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

  app.shoot = id => (shots = shots.then(calm).then(() => shoot(id)));

  app.relayout = () => {
    laying ||= win.requestAnimationFrame(() => {
      laying = 0;
      app.layout();
    });
  };

  app.layout = () => {
    const { w, h } = stage.size();
    const cam = model.camera;
    const current = tabs.selectedId();
    if (!app.steady && !app.moving) {
      app.live = liveSet(cam, model.cards, w, h, current, app.settings.live);
    } else if (model.cards.has(current)) {
      app.live.add(current);
    }
    const boxes = new Map();
    const spots = new Map();
    const screen = { x: -EDGE, y: -EDGE, w: w + EDGE * 2, h: h + EDGE * 2 };
    const resized = area !== `${w} ${h}`;
    area = `${w} ${h}`;
    const pages = [...app.cards.keys()].map(id => model.cards.get(id)).filter(Boolean).map(card => ({ ...project(cam, card), z: card.z })).filter(box => intersects(screen, box));
    for (const [id, view] of app.cards) {
      const card = model.cards.get(id);
      const tab = tabs.get(id);
      if (!card || !tab) {
        continue;
      }
      const box = project(cam, card);
      boxes.set(card.uid, box);
      spots.set(card.uid, { id, z: card.z, box, title: tab.label });
      const seen = intersects(screen, box);
      if (seen || view.seen !== false || resized) {
        view.setBox(box, card.z);
        view.setCovered(covered(headBox(box), card.z, pages), covered(box, card.z, pages));
      }
      view.seen = seen;
      const zoom = pageZoom(card.zoom, app.rest);
      const shown = app.live.has(id) && panels.show(tab, box, card, cam.k, card.z, zoom, app.rest);
      view.setZoom(shown || zoom);
      view.shield.classList.toggle("cv-live", !!shown && box.w >= LABEL_PX);
      if (!app.live.has(id) && (panels.park(tab) || view.shotUrl === null)) {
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
    const fronts = new Map([...model.cards.values()].filter(c => c.stack).map(c => [c.stack, c.uid]));
    for (const { uid, stack } of model.under.values()) {
      const front = fronts.get(stack);
      if (boxes.has(front)) {
        boxes.set(uid, boxes.get(front));
        spots.set(uid, spots.get(front));
      }
    }
    const closed = app.ghosts.layout(cam, w, h);
    const gone = new Set(closed.map(g => g.uid));
    const ends = new Map([...boxes, ...closed.map(g => [g.uid, g.box])]);
    const linked = app.settings.arrows ? [...model.cards.values(), ...closed].filter(c => ends.has(c.from) && ends.has(c.uid) && ends.get(c.from) !== ends.get(c.uid)) : [];
    const faded = c => gone.has(c.uid) || gone.has(c.from);
    linked.sort((a, b) => faded(a) - faded(b));
    app.notes.layout();
    const away = app.settings.minimap && !app.browsing && !stage.popup;
    stage.map.draw(away ? app.items.all().map(i => ({ ...i, current: i.id === tabs.selectedId() })) : null, viewport(cam, w, h));
    const seenTitle = ({ box, z }) => titleSeen(box, z, pages, w, h);
    const names = app.browsing ? [] : linked.map(c => (faded(c) || seenTitle(spots.get(c.uid)) ? null : c.via));
    const here = tabs.selectedId();
    const edges = linked.map(c => {
      if (faded(c)) {
        return null;
      }
      const [from, to] = [spots.get(c.from), spots.get(c.uid)];
      return { from: from.id, to: to.id, tip: here === to.id ? `\u2190 ${from.title}` : `${to.title} \u2192` };
    });
    stage.links.draw(linked.map(c => [ends.get(c.from), ends.get(c.uid)]), names, linked.filter(faded).length, pages, edges);
  };

  app.render = () => {
    win.cancelAnimationFrame(frame);
    frame = 0;
    app.list = tabs.list();
    const seen = new Set(app.list.map(i => i.id));
    for (const id of [...model.cards.keys(), ...model.under.keys()]) {
      if (!seen.has(id)) {
        model.cards.delete(id);
        model.under.delete(id);
        model.selection.delete(id);
      }
    }
    for (const info of app.list) {
      if (!app.stacks.card(info.id)) {
        spawn(info);
      }
    }
    app.stacks.settle();
    for (const [id, view] of app.cards) {
      if (!model.cards.has(id)) {
        view.remove();
        app.cards.delete(id);
      }
    }
    const infos = new Map(app.list.map(i => [i.id, i]));
    for (const info of app.list) {
      if (info.current) {
        app.anchor = info.id;
      }
      if (!model.cards.has(info.id)) {
        continue;
      }
      let view = app.cards.get(info.id);
      if (!view) {
        view = createCard(doc, info.id);
        app.cards.set(info.id, view);
        view.mount(stage.frames, stage.cards);
      }
      view.setInfo({ ...info, why: model.cards.get(info.id).why, selected: model.selection.has(info.id) });
      const mates = app.stacks.members(info.id).map(id => infos.get(id)).filter(Boolean);
      view.setStack(app.list.filter(i => mates.includes(i)), app.settings.pageTabs);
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
    const chosen = app.list.filter(i => model.selection.has(i.id));
    stage.hud.setPages(app.list.findIndex(i => i.id === tabs.selectedId()), app.list.length);
    stage.hud.setSelection({ pages: chosen.length, grouped: chosen.some(i => i.group), total: model.selection.size });
    app.layout();
    app.hint?.();
  };

  app.schedule = () => {
    frame ||= win.requestAnimationFrame(app.render);
  };
}
