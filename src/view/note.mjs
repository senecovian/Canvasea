import { INKS, LIGHT_INK, NOTE } from "../core/notes.mjs";
import { h, setText } from "./dom.mjs";
import { paint } from "./paint.mjs";

export function createNoteView(doc, id) {
  const remove = h(doc, "button", { class: "cv-note-delete", title: "Delete note", "aria-label": "Delete note" });
  const caption = h(doc, "span", {}, "Note");
  const head = h(doc, "div", { class: "cv-note-head" }, caption, remove);
  const text = h(doc, "textarea", { class: "cv-note-text", placeholder: "Type here, or pick a pen", spellcheck: "false" });
  const ink = h(doc, "canvas", { class: "cv-note-ink" });
  const paper = h(doc, "div", { class: "cv-note-paper" }, text, ink);
  const size = h(doc, "div", { class: "cv-note-size" });
  const el = h(doc, "div", { class: "cv-note", tabindex: "-1", "data-note": id }, head, paper, size);
  let drawn = "";

  return {
    el,
    ink,
    text,
    place(box, k, z) {
      el.style.transform = `translate(${Math.round(box.x)}px,${Math.round(box.y)}px) scale(${k})`;
      el.style.width = `${box.w / k}px`;
      el.style.height = `${box.h / k}px`;
      el.style.zIndex = z;
    },
    update(note) {
      el.dataset.paper = note.paper;
      el.dataset.pattern = note.pattern;
      text.style.color = note.color ?? "";
      if (text.value !== note.text) {
        text.value = note.text;
      }
    },
    arm: armed => setText(caption, armed ? "Delete again to confirm" : "Note"),
    draw(note, scale, live) {
      const height = note.h - NOTE.head;
      const ratio = Math.min(Math.max(0.25, Math.ceil(scale * 4) / 4), 4096 / Math.max(note.w, height));
      const strokes = live ? [...note.strokes, live] : note.strokes;
      const key = `${ratio}|${note.w}|${height}|${note.paper}|${strokes.length}|${live?.points.length ?? ""}|${live?.points.at(-1) ?? ""}`;
      if (key === drawn && strokes.at(-1) === el.last) {
        return;
      }
      drawn = key;
      el.last = strokes.at(-1);
      ink.width = Math.round(note.w * ratio);
      ink.height = Math.round(height * ratio);
      const ctx = ink.getContext("2d");
      ctx.scale(ratio, ratio);
      paint(ctx, strokes, note.paper === "dark" ? LIGHT_INK : INKS[0]);
    },
  };
}
