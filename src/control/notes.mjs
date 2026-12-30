import { openNotes } from "../bridge/notes.mjs";
import { toWorld } from "../core/geometry.mjs";
import { freeSlot, groupRect } from "../core/layout.mjs";
import { inkOf, sizeOf } from "../core/brush.mjs";
import { commit, createNote, extend, isEmpty, NOTE, SHEET, startStroke, strokeRect } from "../core/notes.mjs";
import { focusCamera, project } from "../core/view.mjs";
import { createNoteView } from "../view/note.mjs";

const ARM_MS = 4000;

export function createNotes(app) {
  const { win, model, stage, tabs } = app;
  const doc = win.document;
  const store = openNotes();
  const views = new Map();
  const dark = win.matchMedia("(prefers-color-scheme: dark)");
  let active = null;
  let live = null;
  let armed = null;

  const rects = () => store.all();
  const inkRects = () => store.get(SHEET).strokes.filter(s => s.tool !== "eraser").map(strokeRect);

  const layout = () => {
    for (const [id, view] of views) {
      if (!store.get(id)) {
        view.el.remove();
        views.delete(id);
      }
    }
    for (const note of store.all()) {
      let view = views.get(note.id);
      if (!view) {
        view = createNoteView(doc, note.id);
        views.set(note.id, view);
        stage.notes.append(view.el);
      }
      view.update(note);
      view.place(project(model.camera, note), model.camera.k, note.z);
      view.draw(note, model.camera.k * win.devicePixelRatio, live?.id === note.id ? live.stroke : null);
      view.el.classList.toggle("cv-active", note.id === active);
      view.el.classList.toggle("cv-typing", note.id === active && app.paint.brush.name === "text");
    }
    const { strokes } = store.get(SHEET);
    stage.sheet.draw(live?.id === SHEET ? [...strokes, live.stroke] : strokes, model.camera, stage.size(), win.devicePixelRatio, dark.matches);
    app.paint.sync();
  };

  const change = (id, apply, typing) => {
    const note = store.get(id);
    if (note) {
      apply(note, store.history(id));
      store.put(note, null, typing);
    }
  };

  const notes = {
    rects,
    inkRects,
    layout,
    change,
    history: id => store.history(id),
    get: id => store.get(id),
    view: id => views.get(id),
    get active() {
      return active;
    },
    get armed() {
      return armed;
    },
    ready: store.ready,
    activate(id) {
      if (id !== active) {
        active = id;
        if (id) {
          change(id, note => (note.z = Math.max(0, ...rects().map(n => n.z)) + 1));
        }
      }
      layout();
    },
    focus(id) {
      const note = store.get(id);
      const { w, h } = stage.size();
      return note ? app.camera.fly(focusCamera(note, w, h, 1)) : Promise.resolve();
    },
    create(point) {
      const size = { w: NOTE.w, h: NOTE.h };
      let spot;
      if (point) {
        const { x, y } = toWorld(model.camera, point.x, point.y);
        spot = { x: x - size.w / 2, y: y - size.h / 2 };
      } else {
        const frames = tabs.groups().map(g => groupRect(g.members.map(i => model.cards.get(i)).filter(Boolean))).filter(Boolean);
        spot = freeSlot([...model.cards.values(), ...frames, ...rects(), ...inkRects()], model.cards.get(app.anchor) ?? { x: 0, y: 0 }, size);
      }
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      store.put(createNote(id, { ...spot, ...size }));
      notes.activate(id);
      app.paint.type();
      notes.focus(id);
      return id;
    },
    remove(id) {
      const note = store.get(id);
      if (!note) {
        return;
      }
      if (armed !== id && !isEmpty(note)) {
        armed = id;
        views.get(id).arm(true);
        app.paint.sync();
        win.setTimeout(() => {
          armed = null;
          views.get(id)?.arm(false);
          app.paint.sync();
        }, ARM_MS);
        return;
      }
      active = active === id ? null : active;
      store.remove(id);
    },
    type: (id, value) => change(id, note => (note.text = value), true),
    move: (id, rect) => change(id, note => Object.assign(note, rect), true),
    drop: () => store.flush(),
    begin(id, x, y, pressure, scale = 1) {
      const { brush } = app.paint;
      live = { id, stroke: startStroke(brush.name, inkOf(brush), Math.round(sizeOf(brush) * scale * 10) / 10, x, y, pressure) };
      layout();
    },
    extend(x, y, pressure, snap) {
      if (live) {
        extend(live.stroke, x, y, pressure, snap);
        layout();
      }
    },
    end() {
      if (live) {
        const { id, stroke } = live;
        live = null;
        change(id, (note, history) => commit(note, history, [...note.strokes, stroke]));
      }
    },
  };

  dark.addEventListener("change", layout);
  const unsubscribe = store.subscribe(layout);
  win.addEventListener("unload", () => {
    dark.removeEventListener("change", layout);
    unsubscribe();
    store.flush();
  });
  return notes;
}
