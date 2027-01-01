import { SETTINGS } from "../core/settings.mjs";
import { h } from "./dom.mjs";

const COLUMNS = [["Look", "Pages", "Closing tabs", "Updates"], ["Moving around", "Bars"]];
const RESET = ["Reset settings", "Click again to reset"];
const LINKS = [["update", "Check for updates"], ["help", "Keyboard shortcuts"], ["import", "Import from another browser"], ["reset", RESET[0]]];

export function createSettingsPanel(doc) {
  const choice = (key, swatch, value, text) => {
    const button = h(doc, "button", { "data-set": key, "data-value": JSON.stringify(value), title: text, "aria-label": text }, swatch ? "" : text);
    if (swatch) {
      button.style.setProperty("--cv-swatch", value);
    }
    return button;
  };
  const nudge = (key, by, text) => h(doc, "button", { "data-num": key, "data-by": by, title: text, "aria-label": text });
  const named = ({ key, label, note }, ...kids) =>
    h(doc, "div", { class: "cv-row", "data-row": key }, h(doc, "span", {}, label), h(doc, "div", { class: "cv-count" }, ...(note ? [note] : []), ...kids));
  const link = ([id, text]) => h(doc, "button", { class: "cv-wide", "data-link": id }, text);
  const toggle = ({ key, label, note }) => {
    const button = h(doc, "button", { class: "cv-switch", role: "switch", "data-toggle": key, "aria-label": label });
    return h(doc, "label", { class: "cv-row", "data-row": key }, h(doc, "span", {}, label), note ? h(doc, "div", { class: "cv-count" }, note, button) : button);
  };
  const field = setting => {
    const { key, label, count: { max, unit } } = setting;
    const input = h(doc, "input", { type: "number", min: "0", max: String(max), step: "1", "data-num": key, "aria-label": label });
    const stepper = h(doc, "div", { class: "cv-seg cv-stepper" }, nudge(key, -1, "Less"), input, nudge(key, 1, "More"));
    return named(setting, stepper, unit);
  };
  const parts = ({ key, label, parts: list }) =>
    h(
      doc,
      "div",
      { class: "cv-parts", role: "group", "aria-label": label },
      h(doc, "span", {}, label),
      ...list.map(([id, text]) => h(doc, "button", { "data-part": key, "data-value": id, title: `Show or hide ${text}` }, text)),
      h(doc, "p", {}, "Click to show or hide. Hidden buttons move into the \u22ef menu.")
    );
  const row = setting => (setting.count ? field : setting.parts ? parts : typeof setting.fallback === "boolean" ? toggle : choices)(setting);
  const choices = setting => {
    const { key, label, options, swatch } = setting;
    return named(
      setting,
      h(doc, "div", { class: swatch ? "cv-seg cv-swatches" : "cv-seg", role: "group", "aria-label": label }, ...options.map(([value, text]) => choice(key, swatch, value, text)))
    );
  };
  const column = names => h(doc, "div", { class: "cv-column" }, ...names.map(section));
  const section = name => h(doc, "section", { "data-section": name }, h(doc, "h2", {}, name), ...SETTINGS.filter(s => s.section === name).map(row));
  const links = h(doc, "div", { class: "cv-links-row" }, ...LINKS.map(link));
  const el = h(doc, "div", { class: "cv-panel cv-settings", role: "dialog", "aria-label": "Canvas settings", hidden: "" }, ...COLUMNS.map(column), links);

  return {
    el,
    askReset(asking) {
      const button = el.querySelector('[data-link="reset"]');
      button.textContent = RESET[Number(asking)];
      button.classList.toggle("cv-asking", asking);
    },
    update(settings) {
      for (const { key, when } of SETTINGS) {
        if (when) {
          el.querySelector(`[data-row="${key}"]`).hidden = !when(settings);
        }
      }
      for (const button of el.querySelectorAll("[data-toggle]")) {
        button.setAttribute("aria-checked", String(settings[button.dataset.toggle]));
      }
      for (const input of el.querySelectorAll("input[data-num]")) {
        if (input !== doc.activeElement) {
          input.value = settings[input.dataset.num];
        }
      }
      for (const button of el.querySelectorAll("[data-set]")) {
        button.setAttribute("aria-pressed", String(button.dataset.value === JSON.stringify(settings[button.dataset.set])));
      }
      for (const button of el.querySelectorAll("[data-part]")) {
        button.setAttribute("aria-pressed", String(!settings[button.dataset.part].split(",").includes(button.dataset.value)));
      }
    },
  };
}
