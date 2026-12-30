import { openNotes, saveImage } from "../bridge/notes.mjs";
import { toWorld } from "../core/geometry.mjs";
import { freeSlot, groupRect } from "../core/layout.mjs";
import { commit, createNote, extend, INKS, isEmpty, NOTE, PATTERNS, SHEET, startStroke, step, strokeRect } from "../core/notes.mjs";
import { focusCamera, INTERACT_K, project } from "../core/view.mjs";
import { createNoteView } from "../view/note.mjs";
import { exportCanvas } from "../view/paint.mjs";
import { createPaintbar } from "../view/paintbar.mjs";

const ARM_MS = 4000;

export function createNotes(app) {
  const { win, model, stage, tabs } = app;
  const doc = win.document;
  const store = openNotes();
  const views = new Map();
  const bar = createPaintbar(doc);
  const tool = { name: "pen", ink: INKS[0], size: 4 };
  let active = null;
  let live = null;
  let armed = null;
  let drawing = false;
  stage.over.insertBefore(bar.el, stage.hud.el);

  const rects = () => store.all();
  const inkRects = () => store.get(SHEET).strokes.filter(s => s.tool !== "eraser").map(strokeRect);

  const placeBar = note => {
    bar.el.hidden = note ? model.camera.k < INTERACT_K : !drawing;
    if (bar.el.hidden) {
      return;
    }
    bar.el.dataset.mode = note ? "note" : "sheet";
    bar.update(tool, note ?? {});
    if (!note) {
      bar.el.style.translate = `${Math.round(Math.max(8, (stage.size().w - bar.el.offsetWidth) / 2))}px 12px`;
      return;
    }
    const box = project(model.camera, note);
    const view = stage.size();
    const { offsetWidth: w, offsetHeight: height } = bar.el;
    const above = box.y - height - 10;
    const y = above >= 8 ? above : Math.min(box.y + box.h + 10, view.h - height - 8);
    bar.el.style.translate = `${Math.round(Math.max(8, Math.min(box.x + (box.w - w) / 2, view.w - w - 8)))}px ${Math.round(Math.max(8, y))}px`;
  };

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
      view.el.classList.toggle("cv-typing", note.id === active && tool.name === "text");
    }
    const { strokes } = store.get(SHEET);
    stage.sheet.draw(live?.id === SHEET ? [...strokes, live.stroke] : strokes, model.camera, stage.size(), win.devicePixelRatio);
    placeBar(store.get(active));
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
    tool,
    get: id => store.get(id),
    view: id => views.get(id),
    get active() {
      return active;
    },
    ready: store.ready,
    get drawing() {
      return drawing;
    },
    setDrawing(on) {
      drawing = on;
      if (on) {
        active = null;
        tool.name = tool.name === "text" ? "pen" : tool.name;
        stage.under.focus();
      }
      stage.host.classList.toggle("cv-drawing", on);
      stage.hud.setDrawing(on);
      layout();
    },
    scribble(x, y, pressure) {
      active = null;
      tool.name = tool.name === "text" ? "pen" : tool.name;
      notes.begin(SHEET, x, y, pressure, 1 / model.camera.k);
    },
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
        win.setTimeout(() => {
          armed = null;
          views.get(id)?.arm(false);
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
      live = { id, stroke: startStroke(tool.name, tool.ink, Math.round(tool.size * scale * 10) / 10, x, y, pressure) };
      layout();
    },
    extend(x, y, pressure) {
      if (live) {
        extend(live.stroke, x, y, pressure);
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
    async act(name, value) {
      const target = active ?? (drawing ? SHEET : null);
      if (name === "tool") {
        tool.name = value;
      } else if (name === "ink") {
        tool.ink = value;
        tool.name = ["text", "eraser"].includes(tool.name) ? "pen" : tool.name;
      } else if (name === "size") {
        tool.size = Number(value);
      } else if (value === "delete") {
        notes.remove(active);
      } else if (name === "paper") {
        change(active, note => (note.paper = value));
      } else if (value === "pattern") {
        change(active, note => (note.pattern = PATTERNS[(PATTERNS.indexOf(note.pattern) + 1) % PATTERNS.length]));
      } else if (value === "undo" || value === "redo") {
        change(target, (note, history) => step(note, history, value === "undo"));
      } else if (value === "clear") {
        change(target, (note, history) => note.strokes.length && commit(note, history, []));
      } else if (value === "save" && store.get(active)) {
        const path = await saveImage(exportCanvas(doc, store.get(active)));
        win.gNotificationBox?.appendNotification("canvasfox-saved", { label: `Note saved to ${path}`, priority: win.gNotificationBox.PRIORITY_INFO_LOW });
        return path;
      }
      layout();
    },
  };

  const unsubscribe = store.subscribe(layout);
  win.addEventListener("unload", () => {
    unsubscribe();
    store.flush();
  });
  return notes;
}
