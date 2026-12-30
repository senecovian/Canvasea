import { toWorld } from "../core/geometry.mjs";

export function attachSheet(app) {
  const { model, stage, notes } = app;
  const { host, under } = stage;
  let pointer = null;

  const at = event => {
    const local = stage.local(event);
    const { x, y } = toWorld(model.camera, local.x, local.y);
    return [x, y, event.pointerType === "pen" ? event.pressure : 0.5];
  };

  under.addEventListener("pointerdown", event => {
    if (!notes.drawing || event.button !== 0 || app.spaceHeld || event.target.closest(".cv-group-head")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    app.camera.stop();
    under.focus();
    under.setPointerCapture(event.pointerId);
    host.classList.add("cv-held");
    pointer = event.pointerId;
    notes.scribble(...at(event));
  });

  under.addEventListener("pointermove", event => {
    if (event.pointerId === pointer) {
      notes.extend(...at(event));
    }
  });

  const finish = event => {
    if (event.pointerId === pointer) {
      pointer = null;
      host.classList.remove("cv-held");
      notes.end();
    }
  };
  under.addEventListener("pointerup", finish);
  under.addEventListener("pointercancel", finish);
}
