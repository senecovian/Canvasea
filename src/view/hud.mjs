import { h, setText } from "./dom.mjs";

const ITEMS = [
  ["newTab", "New", "New tab"],
  ["newNote", "Note", "New note (M)"],
  ["draw", "Draw", "Draw on the canvas (D)"],
  ["group", "Group", "Group selection (G)"],
  ["ungroup", "Ungroup", "Ungroup selection (Shift+G)"],
  ["tidy", "Tidy", "Arrange pages (T)"],
  ["closeAll", "Close all", "Close every unpinned tab (click twice)"],
  null,
  ["zoomOut", "", "Zoom out"],
  ["actual", "100%", "Switch between page zoom and full size"],
  ["zoomIn", "", "Zoom in"],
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
    buttons[cmd] = h(doc, "button", { "data-cmd": cmd, title, "aria-label": title }, label);
    el.append(buttons[cmd]);
  }

  return {
    el,
    setZoom: k => setText(buttons.actual, `${Math.round(k * 100)}%`),
    setCloseAll(count) {
      buttons.closeAll.classList.toggle("cv-armed", !!count);
      setText(buttons.closeAll, count ? `Close ${count} ${count === 1 ? "tab" : "tabs"}?` : "Close all");
    },
    setDrawing(on) {
      buttons.draw.classList.toggle("cv-on", on);
      buttons.draw.setAttribute("aria-pressed", String(on));
    },
    setSelection(count, grouped) {
      buttons.group.hidden = !count;
      buttons.ungroup.hidden = !grouped;
    },
  };
}
