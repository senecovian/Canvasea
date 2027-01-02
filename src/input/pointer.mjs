import { toWorld } from "../core/geometry.mjs";
import { select, toggle } from "../core/model.mjs";
import { INTERACT_K } from "../core/view.mjs";
import { createAutopan, follow } from "./autopan.mjs";
import { createGestures } from "./gestures.mjs";
import { createLoop } from "./loop.mjs";
import { createThrough } from "./through.mjs";

const SLOP = 4;
const CONTROLS = ".cv-hud, .cv-panel, .cv-hint, .cv-toast, .cv-paintbar, .cv-map, .cv-ghost, button:not(.cv-tab-go), [contenteditable=plaintext-only]";

export function attachPointer(app) {
  const { model, tabs, stage, notes, items } = app;
  const { host, under } = stage;
  const gestures = createGestures(app);
  const through = createThrough(app);
  let drag = null;

  const groupFrom = el => el.closest(".cv-group")?.dataset.group;
  const ours = target => target.closest?.("#canvasfox, #canvasfox-top");
  const panHeld = event => app.paint.drawing && event.button === 2 && !event.shiftKey;

  app.pick = (target, point) => {
    const el = target.closest("[data-note], .cv-head, .cv-shield, .cv-size");
    if (el) {
      return el.dataset.note ?? Number(el.dataset.id);
    }
    return ours(target) && !target.closest(".cv-group-head") ? notes.strokeAt(toWorld(model.camera, point.x, point.y)) : null;
  };

  app.rename = id =>
    app.groups.get(id).rename(label => {
      if (label !== null) {
        tabs.rename(id, label);
      }
      under.focus();
      app.schedule();
    });
  const grab = (event, id) => {
    const adding = event.shiftKey || event.ctrlKey || event.metaKey;
    if (adding) {
      toggle(model, id);
    } else if (!model.selection.has(id)) {
      select(model, [id]);
    }
    const far = model.camera.k < INTERACT_K && !adding;
    let click = null;
    if (model.cards.has(id)) {
      app.select(id);
      click = far && event.target.closest(".cv-shield") ? () => (through.passes(event) ? through.click(event) : app.camera.focus(id)) : null;
    } else if (notes.get(id)) {
      const waits = notes.get(id).image && notes.active !== id;
      if (!waits) {
        notes.activate(id);
      }
      click = far ? () => notes.focus(id) : waits ? () => notes.activate(id) : null;
    }
    under.focus();
    app.render();
    return gestures.move(model.selection.has(id) ? [...model.selection].filter(items.rect) : [], true, click);
  };

  const begin = event => {
    const { target } = event;
    const point = stage.local(event);
    if (event.button === 1 || app.spaceHeld) {
      return gestures.pan();
    }
    const id = app.pick(target, point);
    if (id !== null && target.closest(".cv-size, .cv-note-size") && model.camera.k >= (notes.get(id) ? INTERACT_K : 0)) {
      return gestures.resize(id);
    }
    if (id !== null) {
      return gestures.tear(event) ?? grab(event, id);
    }
    const edge = target.closest("[data-to]")?.dataset;
    if (edge && !event.shiftKey) {
      under.focus();
      return { ...gestures.pan(), click: () => app.camera.focus(Number(tabs.selectedId() === Number(edge.to) ? edge.from : edge.to)) };
    }
    const group = groupFrom(target);
    if (group && !event.shiftKey) {
      select(model, items.inGroup(group));
      app.render();
      return gestures.move([...model.selection], false);
    }
    under.focus();
    if (event.shiftKey) {
      return gestures.marquee(point);
    }
    model.selection.clear();
    app.render();
    return gestures.pan();
  };

  host.addEventListener("dragstart", event => ours(event.target) && event.preventDefault());

  host.addEventListener("pointerdown", event => {
    const { target, button } = event;
    const panning = panHeld(event);
    if (notes.active && !panning && !target.closest?.(".cv-note, .cv-paintbar, .cv-hud, .cv-panel")) {
      notes.activate(null);
    }
    if (!event.isPrimary || (button > 1 && !panning) || !ours(target) || target.closest(CONTROLS)) {
      return;
    }
    event.preventDefault();
    app.camera.stop();
    drag = { x: event.clientX, y: event.clientY, pointer: event.pointerId, moved: false, ...(panning ? gestures.pan() : begin(event)) };
    drag.wrap = createLoop(app, drag.x, drag.y);
    drag.pan = drag.scroll && app.settings.edgePan ? createAutopan(app, () => follow(drag)) : null;
    host.classList.add("cv-held");
  });

  app.win.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.pointer) {
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    if (!drag.moved) {
      if (Math.hypot(point.x - drag.x, point.y - drag.y) < SLOP) {
        return;
      }
      drag.moved = true;
      host.setPointerCapture(event.pointerId);
      host.classList.add("cv-dragging");
    }
    drag.last = { ...drag.wrap.delta(point, event.timeStamp), event };
    if (!drag.pan?.active) {
      follow(drag);
    }
    drag.pan?.aim(point, drag);
    if (drag.loop && app.settings.loop && event.pointerType === "mouse") {
      drag.wrap.aim(point, event.timeStamp);
    }
  });

  const finish = event => {
    if (!drag || (event.type !== "deactivate" && event.pointerId !== drag.pointer)) {
      return;
    }
    drag.wrap.stop();
    drag.pan?.end();
    if (drag.moved) {
      drag.end?.(event.type === "pointerup");
    } else if (event.type === "pointerup") {
      drag.click?.();
    }
    host.classList.remove("cv-dragging", "cv-held");
    drag = null;
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => host.addEventListener(type, finish));
  ["pointerup", "deactivate"].forEach(type => app.win.addEventListener(type, finish));

  host.addEventListener("click", event => {
    const { target } = event;
    if (!ours(target)) {
      return;
    }
    const cmd = target.closest("[data-cmd]")?.dataset.cmd;
    const zoom = target.closest("[data-zoom]")?.dataset.zoom;
    const card = target.closest("[data-id]");
    const nav = target.closest("[data-nav]")?.dataset.nav;
    const away = target.closest(".cv-head") && Number(card.dataset.id) !== tabs.selectedId();
    if (event.detail && target.closest("button") && !target.closest(".cv-panel, .cv-paintbar")) {
      under.focus();
    }
    if (cmd) {
      app.commands[cmd](cmd === "frame" ? Number(card.dataset.id) : undefined);
    } else if (nav) {
      tabs.nav(Number(card.dataset.id), nav);
    } else if (zoom !== undefined) {
      app.commands.pageZoom(Number(card.dataset.id), Number(zoom));
    } else if (target.closest("[data-tab]")) {
      app.stacks.pick(target, Number(card.dataset.id));
    } else if (target.closest(".cv-why")) {
      app.commands.why(Number(card.dataset.id));
    } else if (target.closest(".cv-close")) {
      under.focus();
      app.commands.deleteItems(app.stacks.members(Number(card.dataset.id)));
    } else if (target.closest(".cv-note-source")) {
      app.commands.openSource(target.closest(".cv-note").dataset.note);
    } else if (target.closest(".cv-note-delete")) {
      app.commands.deleteItems([target.closest(".cv-note").dataset.note]);
    } else if (target.closest(".cv-dot")) {
      tabs.recolor(groupFrom(target));
    }
    if (!cmd && !away && app.browsing && !app.paint.drawing && under.ownerDocument.activeElement === under && target.closest("button:not(.cv-ghost-restore)")) {
      tabs.focusPage();
    }
  });

  host.addEventListener("dblclick", event => {
    const { target } = event;
    if (!ours(target) || through.passes(event) || target.closest(CONTROLS) || target.closest(".cv-note-paper, .cv-note-size, .cv-size")) {
      return;
    }
    const id = app.pick(target, stage.local(event));
    if (model.cards.has(id)) {
      app.camera.focus(id);
    } else if (notes.get(id)) {
      notes.focus(id);
    } else if (target.closest(".cv-group-head")) {
      app.rename(groupFrom(target));
    } else if (id === null && target === under && !app.paint.drawing) {
      app.commands.newTab(stage.local(event));
    }
  });

  host.addEventListener("contextmenu", event => {
    if (ours(event.target) && !event.target.closest("textarea, input, .cv-panel, .cv-hud, .cv-paintbar")) {
      event.preventDefault();
      event.stopPropagation();
      if (!panHeld(event)) {
        app.menu.open(event);
      }
    }
  });
}
