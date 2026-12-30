import { NOTE } from "../core/notes.mjs";
import { INTERACT_K } from "../core/view.mjs";

export function attachNotes(app) {
  const { model, stage, notes, paint, ink } = app;
  const { over, notes: layer } = stage;
  let stroke = null;

  layer.addEventListener("pointerdown", event => {
    const el = event.target.closest(".cv-note");
    if (!event.target.closest(".cv-note-paper") || event.button !== 0 || app.spaceHeld || event.shiftKey || model.camera.k < INTERACT_K) {
      return;
    }
    const id = el.dataset.note;
    if (notes.get(id).image && notes.active !== id) {
      return;
    }
    event.stopPropagation();
    app.camera.stop();
    model.selection.clear();
    notes.activate(id);
    app.schedule();
    if (paint.brush.name === "text") {
      return;
    }
    event.preventDefault();
    el.focus({ preventScroll: true });
    el.setPointerCapture(event.pointerId);
    const box = notes.view(id).ink.getBoundingClientRect();
    const { k } = model.camera;
    stroke = { pointer: event.pointerId, at: e => [(e.clientX - box.left) / k, (e.clientY - box.top) / k, e.pointerType === "pen" ? e.pressure : 0.5] };
    ink.begin(id, ...stroke.at(event));
  });

  layer.addEventListener("pointermove", event => {
    if (stroke?.pointer === event.pointerId) {
      ink.extend(...stroke.at(event), event.shiftKey);
    }
  });

  const finish = event => {
    if (stroke?.pointer === event.pointerId) {
      stroke = null;
      ink.end();
    }
  };
  layer.addEventListener("pointerup", finish);
  layer.addEventListener("pointercancel", finish);

  layer.addEventListener("input", event => {
    const box = event.target;
    notes.change(box.closest(".cv-note").dataset.note, note => {
      note.text = box.value;
      const spare = box.scrollHeight - box.clientHeight;
      note.h = spare > 0 && !note.image ? Math.max(NOTE.minH, note.h + spare) : note.h;
    });
  });

  over.addEventListener("mousedown", event => {
    if (event.target.closest(".cv-paintbar")) {
      event.preventDefault();
    }
  });
  over.addEventListener("click", event => {
    const button = event.target.closest(".cv-paintbar button");
    if (button) {
      const [[name, value]] = Object.entries(button.dataset);
      paint.act(name, value);
    }
  });
}
