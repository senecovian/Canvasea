import { TOOL_KEYS } from "../core/brush.mjs";
import { ACTIONS, keysOf, showKey } from "../core/keys.mjs";
import { TOOLS } from "../core/notes.mjs";
import { h } from "./dom.mjs";

const MOUSE = [
  ["Zoom the canvas", "Ctrl + scroll"],
  ["Zoom only the page", "Ctrl + Shift + scroll"],
  ["Page bigger, smaller, reset", "Ctrl with +, \u2212 or 0"],
  ["Move left and right", "Alt + scroll"],
  ["Pan", "Scroll, drag empty canvas, middle-drag or Space + drag"],
  ["Pan while drawing", "Right-drag"],
  ["Canvas menu while drawing", "Shift + right-click"],
  ["Select several", "Shift + drag, or Shift + click"],
  ["Move without lining up", "Hold Alt while dragging"],
  ["Nudge the selection", "Arrow keys, Shift for bigger steps"],
];

export function createHelp(doc) {
  const mac = /Mac/.test(doc.defaultView.navigator.platform);
  const row = (label, ...right) => h(doc, "div", { class: "cv-row" }, h(doc, "span", {}, label), h(doc, "span", { class: "cv-keys" }, ...right));
  const keys = h(doc, "div", { class: "cv-help-keys" });
  const tools = Object.entries(TOOL_KEYS).map(([key, name]) => row(TOOLS.find(([tool]) => tool === name)[1], h(doc, "kbd", {}, key.toUpperCase())));
  const el = h(
    doc,
    "div",
    { class: "cv-panel cv-help", role: "dialog", "aria-label": "Keyboard shortcuts", hidden: "" },
    h(doc, "section", {}, h(doc, "h2", {}, "Shortcuts"), h(doc, "p", {}, "Work when the canvas is in focus. Click a key to change it."), keys, h(doc, "button", { class: "cv-wide", "data-reset": "keys" }, "Restore default keys")),
    h(doc, "section", {}, h(doc, "h2", {}, "Mouse"), ...MOUSE.map(([label, how]) => row(label, how)), h(doc, "h2", {}, "Notes and drawing"), ...tools, row("Thinner, thicker", h(doc, "kbd", {}, "["), h(doc, "kbd", {}, "]")), row("Perfect strokes, on or off", h(doc, "kbd", {}, "S")), row("Straight lines and squares", "Hold Shift"))
  );

  return {
    el,
    update(map, waiting = null) {
      keys.replaceChildren(
        ...ACTIONS.map(({ id, label }) => {
          const text = id === waiting ? "Press a key\u2026" : keysOf(map, id).map(name => showKey(name, mac)).join("  or  ") || "None";
          return row(label, h(doc, "button", { "data-key": id, "aria-label": `Change key for ${label}` }, text));
        })
      );
    },
  };
}
