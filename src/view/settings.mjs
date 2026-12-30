import { SETTINGS } from "../core/settings.mjs";
import { h } from "./dom.mjs";

const LINKS = [
  ["update", "Check for updates"],
  ["help", "Keyboard shortcuts"],
  ["import", "Import from another browser"],
  ["reset", "Reset settings"],
];

export function createSettingsPanel(doc) {
  const choice = (key, swatch, value, text) => {
    const button = h(doc, "button", { "data-set": key, "data-value": JSON.stringify(value), title: text, "aria-label": text }, swatch ? "" : text);
    if (swatch) {
      button.style.setProperty("--cv-swatch", value);
    }
    return button;
  };
  const nudge = (key, by, text) => h(doc, "button", { "data-num": key, "data-by": by, title: text, "aria-label": text });
  const field = ({ key, label, count: { max, unit } }) => {
    const input = h(doc, "input", { type: "number", min: "0", max: String(max), step: "1", "data-num": key, "aria-label": label });
    const stepper = h(doc, "div", { class: "cv-seg cv-stepper" }, nudge(key, -1, "Less"), input, nudge(key, 1, "More"));
    return h(doc, "div", { class: "cv-row" }, h(doc, "span", {}, label), h(doc, "div", { class: "cv-count" }, unit, stepper));
  };
  const row = setting => (setting.count ? field(setting) : choices(setting));
  const choices = ({ key, label, options, swatch }) =>
    h(
      doc,
      "div",
      { class: "cv-row" },
      h(doc, "span", {}, label),
      h(doc, "div", { class: swatch ? "cv-seg cv-swatches" : "cv-seg", role: "group", "aria-label": label }, ...options.map(([value, text]) => choice(key, swatch, value, text)))
    );
  const names = [...new Set(SETTINGS.map(s => s.section))];
  const sections = names.map(name => h(doc, "section", {}, h(doc, "h2", {}, name), ...SETTINGS.filter(s => s.section === name).map(row)));
  const links = h(doc, "div", { class: "cv-links-row" }, ...LINKS.map(([id, text]) => h(doc, "button", { class: "cv-wide", "data-link": id }, text)));
  const el = h(doc, "div", { class: "cv-panel cv-settings", role: "dialog", "aria-label": "Canvas settings", hidden: "" }, ...sections, links);

  return {
    el,
    update(settings) {
      for (const input of el.querySelectorAll("input[data-num]")) {
        if (input !== doc.activeElement) {
          input.value = settings[input.dataset.num];
        }
      }
      for (const button of el.querySelectorAll("[data-set]")) {
        button.setAttribute("aria-pressed", String(button.dataset.value === JSON.stringify(settings[button.dataset.set])));
      }
    },
  };
}
