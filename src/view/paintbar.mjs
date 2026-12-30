import { INKS, PAPERS, SIZES, TOOLS } from "../core/notes.mjs";
import { h } from "./dom.mjs";
import { icon } from "./icons.mjs";

export function createPaintbar(doc) {
  const button = (key, value, label, ...kids) => h(doc, "button", { [`data-${key}`]: value, title: label, "aria-label": label }, ...kids);
  const swatch = (key, value, color, label) => {
    const el = button(key, value, label);
    el.style.setProperty("--cv-swatch", color);
    el.classList.add("cv-swatch");
    return el;
  };
  const sep = () => h(doc, "span", { class: "cv-sep" });
  const el = h(
    doc,
    "div",
    { class: "cv-paintbar", role: "toolbar", "aria-label": "Note tools", hidden: "" },
    h(
      doc,
      "div",
      { class: "cv-paintrow" },
      ...TOOLS.map(([name, label]) => button("tool", name, label, icon(doc, name))),
      sep(),
      ...SIZES.map(size => {
        const dot = h(doc, "i", {});
        dot.style.width = dot.style.height = `${Math.min(size + 2, 16)}px`;
        return button("size", size, `Width ${size}`, dot);
      }),
      sep(),
      button("act", "undo", "Undo (Ctrl+Z)", icon(doc, "undo")),
      button("act", "redo", "Redo (Ctrl+Y)", icon(doc, "redo")),
      button("act", "clear", "Clear drawing", icon(doc, "clear"))
    ),
    h(
      doc,
      "div",
      { class: "cv-paintrow" },
      ...INKS.map(color => swatch("ink", color, color, `Ink ${color}`)),
      h(
        doc,
        "span",
        { class: "cv-noteonly" },
        sep(),
        ...Object.entries(PAPERS).map(([name, color]) => swatch("paper", name, color, `${name} paper`)),
        sep(),
        button("act", "pattern", "Plain, lines, grid or dots", icon(doc, "pattern")),
        button("act", "save", "Save as image to Downloads", icon(doc, "save")),
        button("act", "delete", "Delete note (Del)", icon(doc, "trash"))
      )
    )
  );

  return {
    el,
    update(tool, note) {
      const pressed = { tool: tool.name, ink: tool.ink, size: String(tool.size), paper: note.paper };
      for (const [key, value] of Object.entries(pressed)) {
        for (const item of el.querySelectorAll(`[data-${key}]`)) {
          item.setAttribute("aria-pressed", String(item.dataset[key] === value));
        }
      }
    },
  };
}
