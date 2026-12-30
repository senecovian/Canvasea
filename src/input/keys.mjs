import { anywhere, combo } from "../core/keys.mjs";

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PAN = 80;
const NUDGE = [10, 100];

export function attachKeys(app) {
  const { win, model, notes, stage } = app;

  const escape = () => {
    if (notes.active) {
      notes.activate(null);
      stage.under.focus();
    } else {
      app.commands.dismiss();
    }
  };

  const arrow = event => {
    const [x, y] = ARROWS[event.key];
    if (model.selection.size) {
      const step = NUDGE[event.shiftKey ? 1 : 0];
      app.commands.nudge(x * step, y * step);
    } else {
      app.commands.pan(x * PAN, y * PAN);
    }
  };

  const onKey = event => {
    const name = combo(event);
    const { target } = event;
    const action = app.keymap.get(name);
    if (!name) {
      return;
    }
    if (action && anywhere(action, name)) {
      app.commands[action]();
    } else if (target !== stage.under && !stage.over.contains(target)) {
      return;
    } else if (target.closest("textarea, input, [contenteditable=plaintext-only]")) {
      if (name !== "Escape" || target.localName !== "textarea") {
        return;
      }
      escape();
    } else if (target.localName === "button" && (name === "Enter" || name === "Space")) {
      return;
    } else if (name === "Escape") {
      escape();
    } else if (name === "Space") {
      app.spaceHeld = true;
    } else if (ARROWS[event.key] && !event.ctrlKey && !event.metaKey && !event.altKey) {
      arrow(event);
    } else if (notes.active && (name === "Delete" || name === "Backspace")) {
      app.commands.deleteItems([notes.active]);
    } else if (app.paint.shortcut(event)) {
    } else if (action) {
      app.commands[action]();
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
      if (event.key === "Alt" && app.altUsed) {
        app.altUsed = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );
  win.addEventListener("blur", () => (app.spaceHeld = app.altUsed = false));
}
