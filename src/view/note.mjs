import { autoInk, isEmpty, lineStep, NOTE } from "../core/notes.mjs";
import { h, setText } from "./dom.mjs";
import { paint } from "./paint.mjs";

export function createNoteView(doc, id, imageUrl) {
  const remove = h(doc, "button", { class: "cv-note-delete", title: "Delete note", "aria-label": "Delete note" });
  const head = h(doc, "div", { class: "cv-note-head" }, remove);
  const text = h(doc, "textarea", { class: "cv-note-text", "aria-label": "Note text", spellcheck: "false" });
  const picture = h(doc, "img", { class: "cv-note-picture", alt: "", hidden: "" });
  const ink = h(doc, "canvas", { class: "cv-note-ink" });
  const paper = h(doc, "div", { class: "cv-note-paper" }, picture, text, ink);
  const size = h(doc, "div", { class: "cv-note-size" });
  const source = h(doc, "button", { class: "cv-note-source", hidden: "" });
  const el = h(doc, "div", { class: "cv-note", tabindex: "-1", "data-note": id }, head, paper, source, size);
  let drawn = [];
  let shown = null;

  return {
    el,
    ink,
    text,
    picture,
    place(box, k, z) {
      el.style.transform = `translate(${Math.round(box.x)}px,${Math.round(box.y)}px) scale(${k})`;
      el.style.width = `${box.w / k}px`;
      el.style.height = `${box.h / k}px`;
      el.style.zIndex = z;
    },
    update(note) {
      el.dataset.paper = note.paper;
      el.dataset.pattern = note.pattern;
      el.style.setProperty("--cv-font", `${note.font}px`);
      el.style.setProperty("--cv-step", `${lineStep(note)}px`);
      text.style.color = note.color ?? "";
      text.placeholder = note.image || note.strokes.length ? "" : "Type here, or pick a pen";
      el.classList.toggle("cv-blank", isEmpty(note));
      source.hidden = !note.source;
      el.classList.toggle("cv-sourced", !!note.source);
      if (note.source) {
        setText(source, note.source.title);
        source.title = note.source.url;
      }
      if (text.value !== note.text) {
        text.value = note.text;
      }
      if (note.image && note.image !== shown) {
        shown = note.image;
        imageUrl(note.image).then(
          url => {
            picture.src = url;
            picture.hidden = false;
          },
          error => console.error(error)
        );
      }
    },
    draw(note, scale, live, dark) {
      const height = note.h - NOTE.head;
      const strokes = live ? [...note.strokes, live] : note.strokes;
      const last = strokes.at(-1);
      const ratio = last ? Math.min(Math.max(0.25, Math.ceil(scale * 4) / 4), 4096 / Math.max(note.w, height)) : 0;
      const auto = autoInk(note.paper, dark);
      const key = [ratio, note.w, height, auto, strokes.length, last, last?.points.length, last?.points.at(-1)];
      if (key.every((value, i) => value === drawn[i])) {
        return;
      }
      drawn = key;
      ink.width = Math.max(1, Math.round(note.w * ratio));
      ink.height = Math.max(1, Math.round(height * ratio));
      const ctx = ink.getContext("2d");
      ctx.scale(ratio, ratio);
      paint(ctx, strokes, auto);
    },
  };
}
