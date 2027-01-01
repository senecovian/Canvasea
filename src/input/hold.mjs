const SLOP = 6;
const MIDDLE = { button: 1, buttons: 4 };

export function attachHold(app) {
  const { win, panels, stage: { host } } = app;
  let held = null;
  let replaying = false;

  const replay = ({ x, y }) =>
    win.requestAnimationFrame(() =>
      win.requestAnimationFrame(() =>
        win.setTimeout(() => {
          replaying = true;
          win.synthesizeMouseEvent("mousedown", x, y, { button: MIDDLE.button, buttons: MIDDLE.buttons, clickCount: 1 });
          win.synthesizeMouseEvent("mouseup", x, y, { button: MIDDLE.button, buttons: 0, clickCount: 1 });
          replaying = false;
        })
      )
    );

  const end = event => {
    const { page, turned, x, y } = held;
    held = null;
    if (!page) {
      return;
    }
    host.classList.remove("cv-held");
    if (event.type === "mouseup") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!turned && Math.hypot(event.clientX - x, event.clientY - y) < SLOP) {
        replay({ x, y });
      }
    }
  };

  app.holding = () => !!held && (held.turned = true);

  win.addEventListener(
    "mousedown",
    event => {
      if (replaying || event.button !== MIDDLE.button || !app.settings.holdZoom) {
        return;
      }
      const { target, clientX: x, clientY: y } = panels.locate(event);
      const page = !!target.closest?.("#tabbrowser-tabpanels");
      if (!host.contains(target) || (page && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey))) {
        return;
      }
      held = { x, y, page, turned: false };
      if (page) {
        event.preventDefault();
        event.stopImmediatePropagation();
        host.classList.add("cv-held");
      }
    },
    true
  );
  win.addEventListener("mouseup", event => held && !replaying && event.button === MIDDLE.button && end(event), true);
  win.addEventListener("mousemove", event => held && !(event.buttons & MIDDLE.buttons) && end(event), true);
  win.addEventListener("deactivate", event => held && end(event));
}
