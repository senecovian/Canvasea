import { closeBoard, imageUrl, saveBoards } from "../bridge/boards.mjs";
import { toWorld } from "../core/geometry.mjs";
import { freeSlot } from "../core/layout.mjs";
import { createHistory, createNote, isEmpty, NOTE, SHEET } from "../core/notes.mjs";
import { moveStroke, newId, touches } from "../core/strokes.mjs";
import { focusCamera, project } from "../core/view.mjs";
import { createNoteView } from "../view/note.mjs";

const PICK_PX = 6;

export function createNotes(app, first) {
  const { win, model, stage } = app;
  const doc = win.document;
  const dark = win.matchMedia("(prefers-color-scheme: dark)");
  const views = new Map();
  const histories = new Map();
  let board = first;
  let active = null;

  const all = () => [...board.notes.values()];
  const get = id => (id === SHEET ? board.sheet : board.notes.get(id));

  const drawSheet = () =>
    stage.sheet.draw({
      strokes: board.sheet.strokes,
      live: app.ink.live(SHEET),
      chosen: board.sheet.strokes.filter(s => model.selection.has(s.id)).map(s => s.id).join("|"),
      camera: model.camera,
      size: stage.size(),
      dpr: win.devicePixelRatio,
      dark: stage.dark(),
      accent: app.settings.accent,
    });

  const drawNote = note => views.get(note.id).draw(note, model.camera.k * win.devicePixelRatio, app.ink.live(note.id), stage.dark());

  const layout = () => {
    for (const [id, view] of views) {
      if (!board.notes.has(id)) {
        view.el.remove();
        views.delete(id);
      }
    }
    for (const note of all()) {
      let view = views.get(note.id);
      if (!view) {
        view = createNoteView(doc, note.id, imageUrl);
        views.set(note.id, view);
        stage.notes.append(view.el);
      }
      view.update(note);
      view.place(project(model.camera, note), model.camera.k, note.z);
      drawNote(note);
      view.el.classList.toggle("cv-active", note.id === active);
      view.el.classList.toggle("cv-selected", model.selection.has(note.id));
      view.el.classList.toggle("cv-typing", note.id === active && app.paint.brush.name === "text");
    }
    drawSheet();
    app.paint.sync();
  };

  const notes = {
    all,
    get,
    layout,
    draw: id => (board.notes.has(id) ? drawNote(board.notes.get(id)) : drawSheet()),
    touch: saveBoards,
    view: id => views.get(id),
    history: id => histories.get(id) ?? histories.set(id, createHistory()).get(id),
    strokes: () => board.sheet.strokes,
    stroke: id => (typeof id === "string" ? board.sheet.strokes.find(s => s.id === id) : undefined),
    get active() {
      return active;
    },
    get board() {
      return board;
    },
    setBoard(next) {
      board = next;
      active = null;
      histories.clear();
      app.history.clear();
      layout();
    },
    setStrokes(strokes) {
      board.sheet.strokes = strokes;
      saveBoards();
    },
    strokeAt({ x, y }) {
      return board.sheet.strokes.findLast(s => s.tool !== "eraser" && touches(s, x, y, PICK_PX / model.camera.k))?.id ?? null;
    },
    put(note) {
      board.notes.set(note.id, note);
      saveBoards();
    },
    erase(ids) {
      const gone = new Set(ids);
      active = gone.has(active) ? null : active;
      ids.forEach(id => board.notes.delete(id));
      if (board.sheet.strokes.some(s => gone.has(s.id))) {
        const left = board.sheet.strokes.filter(s => !gone.has(s.id));
        board.sheet.strokes = left.some(s => s.tool !== "eraser") ? left : [];
      }
      saveBoards();
      layout();
    },
    activate(id) {
      const left = board.notes.get(active);
      if (id !== active && left?.paper === "clear" && isEmpty(left)) {
        board.notes.delete(active);
        saveBoards();
      }
      if (id && id !== active) {
        get(id).z = Math.max(0, ...all().map(n => n.z)) + 1;
        saveBoards();
      }
      active = id;
      layout();
    },
    focus(id) {
      const { w, h } = stage.size();
      const note = board.notes.get(id);
      return note ? app.camera.fly(app.camera.clear(focusCamera(note, w, h, 1), note)) : Promise.resolve();
    },
    create({ point, ...props } = {}) {
      const { paper, pattern } = app.paint.brush;
      const size = { w: props.w ?? NOTE.w, h: props.h ?? NOTE.h };
      let spot;
      if (point) {
        const { x, y } = toWorld(model.camera, point.x, point.y);
        spot = { x: Math.round(x - size.w / 2), y: Math.round(y - size.h / 2) };
      } else {
        spot = freeSlot(app.items.obstacles(), model.cards.get(app.anchor) ?? { x: 0, y: 0 }, size);
      }
      const note = createNote(newId("note-"), { paper, pattern, ...props, ...size, x: spot.x, y: spot.y });
      app.history.run(() => board.notes.set(note.id, note));
      saveBoards();
      notes.activate(note.id);
      return note.id;
    },
    duplicate(id) {
      const { id: _, x, y, ...rest } = structuredClone(board.notes.get(id));
      const note = createNote(newId("note-"), { ...rest, x: x + 40, y: y + 40 });
      board.notes.set(note.id, note);
      return note.id;
    },
    duplicateStroke(id) {
      const stroke = { ...moveStroke(notes.stroke(id), 40, 40), id: newId("ink-") };
      notes.setStrokes([...board.sheet.strokes, stroke]);
      return stroke.id;
    },
    change(id, apply) {
      const note = get(id);
      if (note) {
        apply(note, notes.history(id));
        saveBoards();
        layout();
      }
    },
  };

  dark.addEventListener("change", layout);
  win.addEventListener("unload", () => {
    dark.removeEventListener("change", layout);
    closeBoard(board);
  });
  return notes;
}
