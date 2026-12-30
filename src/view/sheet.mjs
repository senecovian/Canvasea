import { h } from "./dom.mjs";
import { paint } from "./paint.mjs";

export function createSheet(doc) {
  const el = h(doc, "canvas", { class: "cv-sheet" });
  let drawn = [];

  return {
    el,
    draw(strokes, { x, y, k }, size, dpr) {
      const last = strokes.at(-1);
      const key = [x, y, k, size.w, size.h, dpr, strokes.length, last, last?.points.length, last?.points.at(-1)];
      if (key.every((value, i) => value === drawn[i])) {
        return;
      }
      drawn = key;
      el.width = Math.round(size.w * dpr);
      el.height = Math.round(size.h * dpr);
      const ctx = el.getContext("2d");
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
      paint(ctx, strokes);
    },
  };
}
