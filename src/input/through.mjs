import { INTERACT_K } from "../core/view.mjs";

const REPEAT_MS = 500;
const REPEAT_PX = 4;

export function createThrough(app) {
  const { win, model, stage: { host } } = app;
  let last = { x: 0, y: 0, at: 0, count: 0 };

  const send = (x, y, count) => {
    host.classList.add("cv-through");
    win.requestAnimationFrame(() =>
      win.requestAnimationFrame(() =>
        win.setTimeout(() => {
          for (const [type, buttons] of [["mousedown", 1], ["mouseup", 0]]) {
            win.synthesizeMouseEvent(type, x, y, { button: 0, buttons, clickCount: count });
          }
          host.classList.remove("cv-through");
        })
      )
    );
  };

  return {
    passes: ({ target, button, shiftKey, ctrlKey, metaKey }) =>
      !button && !shiftKey && !ctrlKey && !metaKey && app.settings.farClick && model.camera.k < INTERACT_K && !!target.closest(".cv-shield.cv-live"),
    click({ clientX: x, clientY: y }) {
      const at = win.performance.now();
      const repeat = at - last.at < REPEAT_MS && Math.hypot(x - last.x, y - last.y) < REPEAT_PX;
      last = { x, y, at, count: repeat ? last.count + 1 : 1 };
      send(x, y, last.count);
    },
  };
}
