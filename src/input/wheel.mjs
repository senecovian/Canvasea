import { clamp } from "../core/geometry.mjs";

const RELEASE_MS = 1500;
const MOVED_PX = 4;
const GESTURE_MS = 400;
const NOTCH_PX = 48;
const LINE = { zoom: 16, pan: 36 };

export function attachWheel(app) {
  const { win, stage } = app;
  const { host } = stage;
  let held = null;
  let timer = 0;
  let gesture = null;
  let turned = { sum: 0, at: 0 };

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

  const zoomPage = (event, target) => {
    const id = Number(target.closest("[data-id]")?.dataset.id);
    const tab = app.panels.tabFor(target) ?? app.tabs.get(id) ?? win.gBrowser.selectedTab;
    const delta = (event.deltaY || event.deltaX) * (event.deltaMode === win.WheelEvent.DOM_DELTA_LINE ? LINE.zoom : 1);
    const now = win.performance.now();
    const fresh = now - turned.at > GESTURE_MS || turned.sum * delta < 0;
    turned = { sum: (fresh ? 0 : turned.sum) + delta, at: now };
    if (Math.abs(turned.sum) >= NOTCH_PX) {
      turned.sum = 0;
      app.zoomPage(tab, -Math.sign(delta));
    }
  };

  host.addEventListener(
    "wheel",
    event => {
      const spot = app.panels.locate(event);
      const { target } = spot;
      if ((event.ctrlKey || event.metaKey) && event.shiftKey) {
        event.preventDefault();
        event.stopPropagation();
        zoomPage(event, target);
        return;
      }
      const zooming = app.holding() || event.ctrlKey || event.metaKey;
      const sideways = event.altKey && !zooming;
      const strip = !zooming && target.closest(".cv-tabs");
      if (strip && strip.scrollWidth > strip.clientWidth) {
        event.preventDefault();
        event.stopPropagation();
        strip.scrollLeft += (event.deltaY || event.deltaX) * (event.deltaMode === win.WheelEvent.DOM_DELTA_LINE ? LINE.pan : 1);
        return;
      }
      const panning = !zooming && gesture && win.performance.now() - gesture.at < GESTURE_MS && Math.hypot(spot.clientX - gesture.x, spot.clientY - gesture.y) <= MOVED_PX;
      if (!zooming && !sideways && !panning && (target.closest(".cv-panel") || (target.localName === "textarea" && target.scrollHeight > target.clientHeight))) {
        return;
      }
      app.altUsed ||= sideways;
      if (!zooming && !sideways && !app.spaceHeld && !panning) {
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
      gesture = zooming ? null : { at: win.performance.now(), x: spot.clientX, y: spot.clientY };
      const lines = event.deltaMode === win.WheelEvent.DOM_DELTA_LINE;
      if (zooming || (!sideways && !app.spaceHeld && app.settings.wheel === "zoom")) {
        app.camera.zoom(Math.exp(-clamp(event.deltaY * (lines ? LINE.zoom : 1), -60, 60) * 0.004), stage.local(spot));
        return;
      }
      const unit = lines ? LINE.pan : 1;
      const across = (sideways || event.shiftKey) && !event.deltaX;
      app.commands.pan((across ? event.deltaY : event.deltaX) * unit, (across || sideways ? 0 : event.deltaY) * unit);
    },
    { capture: true, passive: false }
  );

  host.addEventListener(
    "mousemove",
    event => {
      const spot = held && app.panels.locate(event);
      if (held && Math.hypot(spot.clientX - held.x, spot.clientY - held.y) > MOVED_PX) {
        release();
      }
    },
    true
  );
}
