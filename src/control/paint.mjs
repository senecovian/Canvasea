import { loadBrush, saveBrush, saveImage } from "../bridge/notes.mjs";
import { drawable, inked, inkOf, nextSize, restoreBrush, sized, sizeOf, TOOL_KEYS, withTool } from "../core/brush.mjs";
import { commit, INKS, PATTERNS, SHEET, step } from "../core/notes.mjs";
import { intersects } from "../core/geometry.mjs";
import { INTERACT_K, project } from "../core/view.mjs";
import { exportCanvas } from "../view/paint.mjs";
import { createPaintbar } from "../view/paintbar.mjs";

export function createPaint(app) {
  const { win, model, stage, notes } = app;
  const doc = win.document;
  const bar = createPaintbar(doc);
  let brush = restoreBrush(loadBrush());
  let drawing = false;
  stage.over.insertBefore(bar.el, stage.hud.el);

  const writing = id => brush.name === "text" && id !== SHEET;
  const target = () => (!bar.el.hidden && bar.el.dataset.mode === "sheet" ? SHEET : notes.active);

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
    if (!note && drawing) {
      brush = drawable(brush);
    }
    if (!beside && !drawing) {
      bar.el.hidden = true;
      return;
    }
    const id = beside ? notes.active : SHEET;
    const text = writing(id);
    const history = notes.history(id);
    bar.update(brush, {
      mode: beside ? "note" : "sheet",
      paper: beside ? note.paper : null,
      ink: text ? (note.color ?? INKS[0]) : brush.name === "eraser" ? null : inkOf(brush),
      size: brush.name === "text" ? null : sizeOf(brush),
      undo: text || history.past.length > 0,
      redo: text || history.future.length > 0,
      clear: notes.get(id).strokes.length > 0,
      armed: notes.armed === notes.active,
    });
    bar.place(beside ? box : null, size);
  };

  const paint = {
    sync,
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
        notes.activate(null);
        stage.under.focus();
      }
      stage.host.classList.toggle("cv-drawing", on);
      stage.hud.setDrawing(on);
      notes.layout();
    },
    type() {
      brush = withTool(brush, "text");
      notes.layout();
      refocus();
    },
    scribble(x, y, pressure) {
      brush = drawable(brush);
      notes.activate(null);
      notes.begin(SHEET, x, y, pressure, 1 / model.camera.k);
    },
    async act(name, value) {
      const id = target();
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
      } else if (value === "pattern") {
        notes.change(id, note => (note.pattern = PATTERNS[(PATTERNS.indexOf(note.pattern) + 1) % PATTERNS.length]));
      } else if ((value === "undo" || value === "redo") && writing(id)) {
        notes.view(id).text.focus({ preventScroll: true });
        doc.execCommand(value);
      } else if (value === "undo" || value === "redo") {
        notes.change(id, (note, history) => step(note, history, value === "undo"));
      } else if (value === "clear") {
        notes.change(id, (note, history) => note.strokes.length && commit(note, history, []));
      } else if (value === "delete") {
        notes.remove(id);
      } else if (value === "save") {
        const path = await saveImage(exportCanvas(doc, notes.get(id)));
        win.gNotificationBox?.appendNotification("canvasfox-saved", { label: `Note saved to ${path}`, priority: win.gNotificationBox.PRIORITY_INFO_LOW });
        return path;
      }
      notes.layout();
      if (name !== "act") {
        refocus();
      }
    },
    shortcut(event) {
      const id = target();
      const key = event.key.toLowerCase();
      if (!id || event.altKey) {
        return false;
      }
      if (event.ctrlKey || event.metaKey) {
        if (key !== "z" && key !== "y") {
          return false;
        }
        paint.act("act", key === "y" || event.shiftKey ? "redo" : "undo");
      } else if (TOOL_KEYS[key] && (key !== "t" || id !== SHEET)) {
        paint.act("tool", TOOL_KEYS[key]);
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
