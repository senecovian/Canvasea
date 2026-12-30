import { h, setText } from "./dom.mjs";

const ITEMS = [
  ["newTab", "New", "New tab"],
  ["newNote", "Note", "New note"],
  ["draw", "Draw", "Draw on the canvas"],
  ["find", "Find", "Find a page, note or command"],
  null,
  ["group", "Group", "Group selected pages"],
  ["ungroup", "Ungroup", "Ungroup selected pages"],
  ["deleteSelected", "Delete", "Delete or close selection"],
  ["tidy", "Tidy", "Tidy the canvas"],
  ["closeAll", "Close all", "Close every unpinned tab (click twice)"],
  null,
  ["zoomOut", "", "Zoom out"],
  ["actual", "100%", "Page zoom or full size"],
  ["zoomIn", "", "Zoom in"],
  ["overview", "Overview", "See everything"],
  null,
  ["help", "?", "Keyboard shortcuts"],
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
    setSelection({ pages, grouped, total }) {
      buttons.group.hidden = !pages;
      buttons.ungroup.hidden = !grouped;
      buttons.deleteSelected.hidden = !total;
      buttons.closeAll.hidden = total > 0;
    },
    setKeys(name) {
      for (const [cmd, , title] of ITEMS.filter(Boolean)) {
        const key = name(cmd);
        buttons[cmd].title = key ? `${title} (${key})` : title;
      }
    },
  };
}
