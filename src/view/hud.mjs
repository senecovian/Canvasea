import { h, setText } from "./dom.mjs";

const ITEMS = [
  ["newTab", "New", "New tab (N)"],
  ["group", "Group", "Group selection (G)"],
  ["ungroup", "Ungroup", "Ungroup selection (Shift+G)"],
  ["tidy", "Tidy", "Arrange cards (T)"],
  null,
  ["zoomOut", "−", "Zoom out (-)"],
  ["actualSize", "100%", "Actual size (0)"],
  ["zoomIn", "+", "Zoom in (+)"],
  ["fitAll", "Fit", "Show everything (F)"],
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
    setZoom: k => setText(buttons.actualSize, `${Math.round(k * 100)}%`),
    setSelection(count, grouped) {
      buttons.group.disabled = !count;
      buttons.ungroup.hidden = !grouped;
    },
  };
}
