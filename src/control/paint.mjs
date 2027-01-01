import { imageUrl } from "../bridge/boards.mjs";
import { reveal } from "../bridge/clipboard.mjs";
import { loadBrush, saveBrush, saveImage } from "../bridge/notes.mjs";
import { drawable, inked, inkOf, nextSize, restoreBrush, sized, sizeOf, TOOL_KEYS, withTool } from "../core/brush.mjs";
import { latin } from "../core/keys.mjs";
import { commit, FONTS, INKS, nextOf, PATTERNS, SHEET, step } from "../core/notes.mjs";
import { intersects } from "../core/geometry.mjs";
import { splitByView } from "../core/strokes.mjs";
import { INTERACT_K, project, viewport } from "../core/view.mjs";
import { exportCanvas } from "../view/paint.mjs";
import { barEnd } from "../core/toolbar.mjs";
import { createPaintbar } from "../view/paintbar.mjs";

export function createPaint(app) {
  const { win, model, stage, notes, history } = app;
  const doc = win.document;
  const bar = createPaintbar(doc);
  let brush = restoreBrush(loadBrush());
  let drawing = false;
  stage.over.insertBefore(bar.el, stage.map.el);

  const writing = id => brush.name === "text" && id !== SHEET;
  const target = () => (!bar.el.hidden && bar.el.dataset.mode === "sheet" ? SHEET : notes.active);

  const inView = () => {
    const { w, h } = stage.size();
    return splitByView(notes.strokes(), viewport(model.camera, w, h));
  };

  const set = next => {
    brush = next;
    saveBrush(brush);
  };

  const refocus = () => {
    const view = notes.view(notes.active);
    if (view && brush.name === "text") {
      view.text.focus({ preventScroll: true });
    } else if (view && doc.activeElement === view.text) {
      view.el.focus({ preventScroll: true });
    }
  };

  const sync = () => {
    const note = notes.get(notes.active);
    const size = stage.size();
    const box = note && project(model.camera, note);
    const beside = !!note && model.camera.k >= INTERACT_K && intersects({ x: 0, y: 0, ...size }, box);
    if (!beside && !drawing) {
      bar.el.hidden = true;
      return;
    }
    const id = beside ? notes.active : SHEET;
    const text = writing(id);
    const past = notes.history(id);
    bar.update(brush, {
      mode: beside ? "note" : "sheet",
      paper: beside ? note.paper : null,
      ink: text ? (note.color ?? INKS[0]) : brush.name === "eraser" ? null : inkOf(brush),
      size: brush.name === "text" ? null : sizeOf(brush),
      undo: text || (beside ? past.past.length > 0 : history.canUndo),
      redo: text || (beside ? past.future.length > 0 : history.canRedo),
      clear: beside ? note.strokes.length > 0 : inView().any,
    });
    bar.place(beside ? box : null, size, barEnd(app.settings));
  };

  const save = async note => {
    let picture = null;
    if (note.image) {
      picture = new win.Image();
      picture.src = await imageUrl(note.image);
      await picture.decode();
    }
    const path = await saveImage(exportCanvas(doc, note, picture));
    stage.toast.show("Saved to your downloads", "Show file", () => reveal(path));
    return path;
  };

  const actions = {
    font: id => notes.change(id, note => (note.font = nextOf(FONTS, note.font))),
    pattern(id) {
      notes.change(id, note => (note.pattern = nextOf(PATTERNS, note.pattern)));
      set({ ...brush, pattern: notes.get(id).pattern });
    },
    undo: id => rewind(id, true),
    redo: id => rewind(id, false),
    clear(id) {
      if (id === SHEET) {
        history.run(() => notes.setStrokes(inView().left));
      } else {
        notes.change(id, (note, past) => note.strokes.length && commit(note, past, []));
      }
    },
    neat: () => set({ ...brush, neat: !brush.neat }),
    delete: id => app.commands.deleteItems([id]),
    save: id => save(notes.get(id)),
  };

  const rewind = (id, back) => {
    if (id === SHEET) {
      history[back ? "undo" : "redo"]();
    } else if (writing(id)) {
      notes.view(id).text.focus({ preventScroll: true });
      doc.execCommand(back ? "undo" : "redo");
    } else {
      notes.change(id, (note, past) => step(note, past, back));
    }
  };

  const paint = {
    sync,
    save,
    get brush() {
      return brush;
    },
    get drawing() {
      return drawing;
    },
    setDrawing(on) {
      drawing = on;
      if (on) {
        brush = drawable(brush);
        model.selection.clear();
        notes.activate(null);
        stage.under.focus();
      }
      stage.host.classList.toggle("cv-drawing", on);
      stage.hud.setDrawing(on);
      app.render();
    },
    type() {
      brush = withTool(brush, "text");
      notes.layout();
      refocus();
    },
    async act(name, value) {
      const id = target();
      let result;
      if (name === "tool") {
        set(withTool(brush, value));
      } else if (name === "size") {
        set(sized(brush, Number(value)));
      } else if (name === "ink" && writing(id)) {
        notes.change(id, note => (note.color = value === INKS[0] ? null : value));
      } else if (name === "ink") {
        set(inked(brush, value));
      } else if (name === "paper") {
        notes.change(id, note => (note.paper = value));
        set(value === "clear" ? brush : { ...brush, paper: value });
      } else {
        result = await actions[value](id);
      }
      notes.layout();
      if (name !== "act" || value === "font") {
        refocus();
      }
      return result;
    },
    shortcut(event) {
      const id = target();
      const key = latin(event).toLowerCase();
      if (!id || event.altKey) {
        return false;
      }
      if (event.ctrlKey || event.metaKey) {
        if (key !== "z" && key !== "y") {
          return false;
        }
        paint.act("act", key === "y" || event.shiftKey ? "redo" : "undo");
      } else if (TOOL_KEYS[key]) {
        paint.act("tool", TOOL_KEYS[key]);
      } else if (key === "s") {
        paint.act("act", "neat");
      } else if (key === "[" || key === "]") {
        paint.act("size", nextSize(brush, key === "]" ? 1 : -1));
      } else {
        return false;
      }
      return true;
    },
  };
  return paint;
}
