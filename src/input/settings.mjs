import { saveSetting } from "../bridge/settings.mjs";

export function attachSettings(app) {
  const { win } = app;
  const { panel } = app.stage;

  panel.el.addEventListener("click", event => {
    const button = event.target.closest("[data-set]");
    if (button) {
      saveSetting(button.dataset.set, JSON.parse(button.dataset.value));
    }
  });

  win.addEventListener(
    "mousedown",
    event => {
      if (!panel.el.hidden && !event.target.closest?.(".cv-panel, [data-cmd=settings]")) {
        panel.close();
      }
    },
    true
  );

  win.addEventListener(
    "keydown",
    event => {
      if (event.key === "Escape" && !panel.el.hidden) {
        event.preventDefault();
        event.stopPropagation();
        panel.close();
      }
    },
    true
  );
}
