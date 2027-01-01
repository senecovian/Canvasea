import { contains, toWorld } from "../core/geometry.mjs";
import { inkOf } from "../core/brush.mjs";
import { INKS, NOTE, SHEET } from "../core/notes.mjs";
import { viewport } from "../core/view.mjs";

const LABEL = { w: 360, h: 100, font: 24 };

export function attachSheet(app) {
  const { model, stage, notes, paint, ink } = app;
  const { host, map, under } = stage;
  let pointer = null;
  let writing = false;

  const at = event => {
    const local = stage.local(event);
    const { x, y } = toWorld(model.camera, local.x, local.y);
    return [x, y, event.pointerType === "pen" ? event.pressure : 0.5];
  };

  const write = event => {
    if (notes.active) {
      notes.activate(null);
      return;
    }
    const { k } = model.camera;
    const { x, y } = stage.local(event);
    const color = inkOf(paint.brush);
    notes.create({ point: { x: x + (LABEL.w / 2 - 14) * k, y: y + (LABEL.h / 2 - NOTE.head - 28) * k }, ...LABEL, paper: "clear", pattern: "plain", color: color === INKS[0] ? null : color });
    paint.type();
  };

  under.addEventListener("pointerdown", event => {
    if (!paint.drawing || event.button !== 0 || app.spaceHeld || event.target.closest(".cv-group-head")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    app.camera.stop();
    under.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    writing = paint.brush.name === "text";
    if (writing) {
      return;
    }
    notes.activate(null);
    under.focus();
    host.classList.add("cv-held");
    ink.begin(SHEET, ...at(event), 1 / model.camera.k);
  });

  under.addEventListener("pointermove", event => {
    if (event.pointerId === pointer && !writing) {
      ink.extend(...at(event), event.shiftKey);
    }
  });

  const finish = event => {
    if (event.pointerId === pointer) {
      pointer = null;
      if (writing) {
        writing = false;
        write(event);
        return;
      }
      host.classList.remove("cv-held");
      ink.end();
    }
  };
  under.addEventListener("pointerup", finish);
  under.addEventListener("pointercancel", finish);

  let grip = null;
  const travel = event => {
    const { x, y } = map.toWorld(event);
    const { w, h } = stage.size();
    const { k } = model.camera;
    app.camera.move({ k, x: w / 2 - (x + grip.x) * k, y: h / 2 - (y + grip.y) * k });
  };
  map.el.addEventListener("pointerdown", event => {
    event.preventDefault();
    map.el.setPointerCapture(event.pointerId);
    const { w, h } = stage.size();
    const seen = viewport(model.camera, w, h);
    const { x, y } = map.toWorld(event);
    grip = contains(seen, x, y) ? { x: seen.x + seen.w / 2 - x, y: seen.y + seen.h / 2 - y } : { x: 0, y: 0 };
    map.hold(true);
    travel(event);
  });
  map.el.addEventListener("pointermove", event => grip && event.buttons & 1 && travel(event));
  const release = () => {
    if (grip) {
      grip = null;
      map.hold(false);
      app.schedule();
    }
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => map.el.addEventListener(type, release));
}
