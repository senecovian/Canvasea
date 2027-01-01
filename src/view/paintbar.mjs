import { TOOL_KEYS } from "../core/brush.mjs";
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
  const hint = name => Object.keys(TOOL_KEYS).find(key => TOOL_KEYS[key] === name).toUpperCase();
  const push = () => h(doc, "span", { class: "cv-push" });
  const row = (kind, ...kids) => h(doc, "div", { class: `cv-paintrow${kind}` }, ...kids);
  const tools = (...names) => names.map(name => button("tool", name, `${TOOLS.find(([tool]) => tool === name)[1]} (${hint(name)})`, icon(doc, name)));
  const el = h(
    doc,
    "div",
    { class: "cv-paintbar", role: "toolbar", "aria-label": "Note tools", hidden: "" },
    row(
      "",
      ...tools("text"),
      sep(),
      ...tools("pen", "marker", "eraser"),
      sep(),
      ...tools("line", "arrow", "rect", "ellipse"),
      push(),
      button("act", "undo", "Undo (Ctrl+Z)", icon(doc, "undo")),
      button("act", "redo", "Redo (Ctrl+Y)", icon(doc, "redo")),
      button("act", "clear", "Clear", icon(doc, "clear"))
    ),
    row(
      "",
      ...INKS.map(color => swatch("ink", color, color, `Ink ${color}`)),
      sep(),
      ...SIZES.map(size => {
        const dot = h(doc, "i", {});
        dot.style.width = dot.style.height = `${Math.min(size + 2, 16)}px`;
        return button("size", size, `Width ${size} ([ and ])`, dot);
      }),
      sep(),
      push(),
      button("act", "neat", "Perfect strokes: clean shapes and smooth lines from rough drawing (S)", icon(doc, "neat"))
    ),
    row(
      " cv-noteonly",
      ...Object.entries(PAPERS).map(([name, color]) => swatch("paper", name, color, name === "clear" ? "No paper" : `${name} paper`)),
      sep(),
      button("act", "pattern", "Plain, lines, grid or dots", icon(doc, "pattern")),
      button("act", "font", "Text size", icon(doc, "font")),
      push(),
      button("act", "save", "Save as image to Downloads", icon(doc, "save")),
      button("act", "delete", "Delete note (Del)", icon(doc, "trash"))
    )
  );

  const act = name => el.querySelector(`[data-act="${name}"]`);

  return {
    el,
    update(brush, state) {
      el.dataset.mode = state.mode;
      const pressed = { tool: brush.name, ink: state.ink, size: String(state.size), paper: state.paper };
      for (const [key, value] of Object.entries(pressed)) {
        for (const item of el.querySelectorAll(`[data-${key}]`)) {
          item.setAttribute("aria-pressed", String(item.dataset[key] === value));
        }
      }
      for (const name of ["undo", "redo", "clear"]) {
        act(name).disabled = !state[name];
      }
      act("neat").setAttribute("aria-pressed", String(brush.neat));
      act("clear").title = act("clear").ariaLabel = state.mode === "note" ? "Clear all drawing on this note" : "Clear the drawings in view";
      el.style.setProperty("--cv-now", state.size && state.ink && state.ink !== INKS[0] ? state.ink : "currentColor");
    },
    place(box, view, below) {
      el.hidden = false;
      const { offsetWidth: w, offsetHeight: height } = el;
      let x = (view.w - w) / 2;
      let y = below + 12;
      if (box) {
        x = box.x + (box.w - w) / 2;
        y = box.y - height - 10 >= 8 ? box.y - height - 10 : Math.min(box.y + box.h + 10, view.h - height - 8);
      }
      el.style.translate = `${Math.round(Math.max(8, Math.min(x, view.w - w - 8)))}px ${Math.round(Math.max(8, y))}px`;
    },
  };
}
