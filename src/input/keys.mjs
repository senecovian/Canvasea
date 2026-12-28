const PLAIN = {
  Enter: "enter",
  Escape: "dismiss",
  Delete: "closeSelected",
  Backspace: "closeSelected",
  n: "newTab",
  g: "group",
  G: "ungroup",
  t: "tidy",
  f: "fitAll",
  0: "actualSize",
  "+": "zoomIn",
  "=": "zoomIn",
  "-": "zoomOut",
};
const ACCEL = { a: "selectAll", w: "closeSelected", 0: "actualSize", "+": "zoomIn", "=": "zoomIn", "-": "zoomOut" };
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function attachKeys(app) {
  const { win, stage } = app;

  const onKey = event => {
    const accel = event.ctrlKey || event.metaKey;
    if (accel && event.shiftKey && event.code === "Space") {
      event.preventDefault();
      event.stopPropagation();
      app.toggle();
      return;
    }
    if (stage.root.hidden || event.target !== stage.root || event.altKey) {
      return;
    }
    if (event.code === "Space") {
      app.spaceHeld = true;
      event.preventDefault();
      return;
    }
    const arrow = ARROWS[event.key];
    if (arrow && !accel) {
      const step = event.shiftKey ? 64 : 16;
      app.commands.nudge(arrow[0] * step, arrow[1] * step);
    } else {
      const name = (accel ? ACCEL : PLAIN)[event.key];
      const closingNothing = accel && name === "closeSelected" && !app.model.selection.size;
      if (!name || closingNothing) {
        return;
      }
      app.commands[name]();
    }
    event.preventDefault();
    event.stopPropagation();
  };

  win.addEventListener("keydown", onKey, true);
  win.addEventListener(
    "keyup",
    event => {
      if (event.code === "Space") {
        app.spaceHeld = false;
      }
    },
    true
  );
  win.addEventListener("blur", () => (app.spaceHeld = false));
}
