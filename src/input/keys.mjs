const PLAIN = {
  Enter: "enter",
  Escape: "dismiss",
  Delete: "closeSelected",
  Backspace: "closeSelected",
  n: "newTab",
  m: "newNote",
  d: "draw",
  g: "group",
  G: "ungroup",
  t: "tidy",
  f: "overview",
  0: "actual",
  "+": "zoomIn",
  "=": "zoomIn",
  "-": "zoomOut",
};
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function attachKeys(app) {
  const { win, stage } = app;

  const onKey = event => {
    const accel = event.ctrlKey || event.metaKey;
    if (accel && event.shiftKey && event.code === "Space") {
      event.preventDefault();
      event.stopPropagation();
      app.camera.toggle();
      return;
    }
    if (event.target !== stage.under || event.altKey) {
      return;
    }
    if (event.code === "Space") {
      app.spaceHeld = true;
    } else if (ARROWS[event.key] && !accel) {
      const [x, y] = ARROWS[event.key];
      app.commands.pan(x * 80, y * 80);
    } else if (accel && app.notes.drawing && ["z", "y"].includes(event.key.toLowerCase())) {
      app.notes.act("act", event.key.toLowerCase() === "y" || event.shiftKey ? "redo" : "undo");
    } else if (accel && event.key === "a") {
      app.commands.selectAll();
    } else if (!accel && PLAIN[event.key]) {
      app.commands[PLAIN[event.key]]();
    } else {
      return;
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
