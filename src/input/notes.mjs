import { NOTE } from "../core/notes.mjs";
import { INTERACT_K } from "../core/view.mjs";

export function attachNotes(app) {
  const { model, stage, notes, paint } = app;
  const { over, under, notes: layer } = stage;
  let drag = null;

  const begin = (event, el, id) => {
    const note = notes.get(id);
    const k = model.camera.k;
    const start = { x: note.x, y: note.y, w: note.w, h: note.h };
    const move = (dx, dy) => notes.move(id, { x: start.x + dx / k, y: start.y + dy / k });
    if (k < INTERACT_K) {
      return { move, end: notes.drop, click: () => notes.focus(id) };
    }
    if (event.target.closest(".cv-note-size")) {
      return {
        move: (dx, dy) => notes.move(id, { w: Math.round(Math.max(NOTE.minW, start.w + dx / k)), h: Math.round(Math.max(NOTE.minH, start.h + dy / k)) }),
        end: notes.drop,
      };
    }
    if (event.target.closest(".cv-note-head")) {
      return { move, end: notes.drop };
    }
    if (paint.brush.name === "text") {
      return null;
    }
    const box = notes.view(id).ink.getBoundingClientRect();
    const local = e => [(e.clientX - box.left) / k, (e.clientY - box.top) / k, e.pointerType === "pen" ? e.pressure : 0.5];
    notes.begin(id, ...local(event));
    return { draw: e => notes.extend(...local(e), e.shiftKey), end: notes.end };
  };

  layer.addEventListener("pointerdown", event => {
    const el = event.target.closest(".cv-note");
    if (!el || event.button !== 0 || app.spaceHeld) {
      return;
    }
    const id = el.dataset.note;
    notes.activate(id);
    if (event.target.closest("button")) {
      return;
    }
    app.camera.stop();
    const action = begin(event, el, id);
    if (!action) {
      return;
    }
    event.preventDefault();
    el.focus({ preventScroll: true });
    el.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, moved: false, ...action };
  });

  layer.addEventListener("pointermove", event => {
    if (!drag) {
      return;
    }
    if (drag.draw) {
      drag.draw(event);
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (drag.moved || Math.hypot(dx, dy) >= 4) {
      drag.moved = true;
      drag.move(dx, dy);
    }
  });

  const finish = () => {
    if (drag) {
      drag.moved || drag.draw ? drag.end() : drag.click?.();
      drag = null;
    }
  };
  layer.addEventListener("pointerup", finish);
  layer.addEventListener("pointercancel", finish);

  layer.addEventListener("click", event => {
    const el = event.target.closest(".cv-note-delete")?.closest(".cv-note");
    if (el) {
      notes.remove(el.dataset.note);
    }
  });
  layer.addEventListener("dblclick", event => {
    if (event.target.closest(".cv-note-head") && !event.target.closest("button")) {
      notes.focus(event.target.closest(".cv-note").dataset.note);
    }
  });
  layer.addEventListener("input", event => {
    const id = event.target.closest(".cv-note").dataset.note;
    const box = event.target;
    notes.type(id, box.value);
    const overflow = box.scrollHeight - box.clientHeight;
    if (overflow > 0) {
      notes.move(id, { h: notes.get(id).h + overflow });
    }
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

  over.addEventListener("keydown", event => {
    if (!event.target.closest(".cv-note, .cv-paintbar")) {
      return;
    }
    const writing = event.target.localName === "textarea";
    if (event.key === "Escape") {
      notes.activate(null);
      under.focus();
    } else if (writing) {
      return;
    } else if ((event.key === "Delete" || event.key === "Backspace") && notes.active) {
      notes.remove(notes.active);
    } else if (event.code === "Space") {
      app.spaceHeld = true;
    } else if (!paint.shortcut(event)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  });

  stage.host.addEventListener("pointerdown", event => {
    if (notes.active && !event.target.closest(".cv-note, .cv-paintbar, .cv-hud")) {
      notes.activate(null);
    }
  });
}
