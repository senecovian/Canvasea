import { clamp } from "../core/geometry.mjs";

const RELEASE_MS = 1500;
const MOVED_PX = 4;

export function attachWheel(app) {
  const { win, stage } = app;
  const { host } = stage;
  let held = null;
  let timer = 0;

  const release = () => {
    held = null;
    host.classList.remove("cv-through");
  };

  const handOver = event => {
    const first = !held;
    held ??= { x: event.clientX, y: event.clientY, dx: 0, dy: 0, mode: event.deltaMode };
    held.dx += event.deltaX;
    held.dy += event.deltaY;
    if (!first) {
      return;
    }
    host.classList.add("cv-through");
    const send = () => {
      if (held) {
        const { x, y, dx, dy, mode } = held;
        win.windowUtils.sendWheelEvent(x, y, dx, dy, 0, mode, 0, Math.sign(dx), Math.sign(dy), 0);
      }
    };
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => win.setTimeout(send)));
  };

  host.addEventListener(
    "wheel",
    event => {
      const { target } = event;
      if (target.closest(".cv-hud, .cv-panel, .cv-hint, .cv-paintbar") || (target.localName === "textarea" && target.scrollHeight > target.clientHeight)) {
        return;
      }
      const zooming = event.ctrlKey || event.metaKey;
      if (!zooming && !app.spaceHeld) {
        if (host.classList.contains("cv-through")) {
          win.clearTimeout(timer);
          timer = win.setTimeout(release, RELEASE_MS);
        }
        if (target.closest("#tabbrowser-tabpanels")) {
          return;
        }
        const shield = target.closest(".cv-shield");
        if (shield && app.live.has(Number(shield.dataset.id))) {
          event.preventDefault();
          event.stopPropagation();
          handOver(event);
          return;
        }
      }
      event.preventDefault();
      event.stopPropagation();
      release();
      const unit = event.deltaMode === win.WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      if (zooming || (!app.spaceHeld && app.settings.wheel === "zoom")) {
        app.camera.zoom(Math.exp(-clamp(event.deltaY * unit, -60, 60) * 0.004), stage.local(event));
      } else {
        app.commands.pan(event.deltaX * unit, event.deltaY * unit);
      }
    },
    { capture: true, passive: false }
  );

  host.addEventListener(
    "mousemove",
    event => {
      if (held && Math.hypot(event.clientX - held.x, event.clientY - held.y) > MOVED_PX) {
        release();
      }
    },
    true
  );
}
