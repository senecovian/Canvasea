import { h, setText } from "./dom.mjs";

const ITEMS = [
  ["newTab", "New", "New tab"],
  ["group", "Group", "Group selection (G)"],
  ["ungroup", "Ungroup", "Ungroup selection (Shift+G)"],
  ["tidy", "Tidy", "Arrange pages (T)"],
  null,
  ["zoomOut", "−", "Zoom out"],
  ["actual", "100%", "Switch between page zoom and full size"],
  ["zoomIn", "+", "Zoom in"],
  ["overview", "Overview", "Show everything (Ctrl+Shift+Space)"],
  null,
  ["settings", "Settings", "Canvas settings"],
];

export function createHud(doc) {
  const buttons = {};
  const el = h(doc, "div", { class: "cv-hud" });
  for (const item of ITEMS) {
    if (!item) {
      el.append(h(doc, "span", { class: "cv-sep" }));
      continue;
    }
    const [cmd, label, title] = item;
    buttons[cmd] = h(doc, "button", { "data-cmd": cmd, title }, label);
    el.append(buttons[cmd]);
  }

  return {
    el,
    setZoom: k => setText(buttons.actual, `${Math.round(k * 100)}%`),
    setSelection(count, grouped) {
      buttons.group.hidden = !count;
      buttons.ungroup.hidden = !grouped;
    },
  };
}
