import { SETTINGS } from "../core/settings.mjs";
import { h } from "./dom.mjs";

export function createSettingsPanel(doc) {
  const rows = SETTINGS.map(({ key, label, options }) =>
    h(
      doc,
      "div",
      { class: "cv-row" },
      h(doc, "span", {}, label),
      h(
        doc,
        "div",
        { class: "cv-seg", role: "group", "aria-label": label },
        ...options.map(([value, text]) => h(doc, "button", { "data-set": key, "data-value": JSON.stringify(value) }, text))
      )
    )
  );
  const el = h(doc, "div", { class: "cv-panel", role: "dialog", "aria-label": "Canvas settings", hidden: "" }, ...rows);

  return {
    el,
    toggle: () => (el.hidden = !el.hidden),
    close: () => (el.hidden = true),
    update(settings) {
      for (const button of el.querySelectorAll("[data-set]")) {
        button.setAttribute("aria-pressed", String(button.dataset.value === JSON.stringify(settings[button.dataset.set])));
      }
    },
  };
}
