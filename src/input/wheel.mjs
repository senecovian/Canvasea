import { clamp } from "../core/geometry.mjs";

export function attachWheel(app) {
  const { win, stage } = app;
  const { host } = stage;
  host.addEventListener(
    "wheel",
    event => {
      const zooming = event.ctrlKey || event.metaKey;
      if (!zooming && !app.spaceHeld && event.target.closest("#tabbrowser-tabpanels")) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const unit = event.deltaMode === win.WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      if (zooming) {
        app.camera.zoom(Math.exp(-clamp(event.deltaY * unit, -60, 60) * 0.004), stage.local(event));
      } else {
        app.commands.pan(event.deltaX * unit, event.deltaY * unit);
      }
    },
    { capture: true, passive: false }
  );
}
