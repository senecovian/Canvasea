import { toWorld } from "../core/geometry.mjs";
import { INKS, LIGHT_INK } from "../core/notes.mjs";
import { inkBox } from "../core/strokes.mjs";
import { h } from "./dom.mjs";
import { paint } from "./paint.mjs";

export function createSheet(doc) {
  const el = h(doc, "canvas", { class: "cv-sheet" });
  let drawn = [];

  return {
    el,
    draw({ strokes, live, chosen, camera, size, dpr, dark, accent }) {
      const { x, y, k } = camera;
      const empty = !strokes.length && !live;
      const key = empty ? [size.w, size.h, null] : [size.w, size.h, strokes, x, y, k, dpr, dark, accent, chosen, live, live?.points.length, live?.points.at(-1)];
      if (key.length === drawn.length && key.every((value, i) => value === drawn[i])) {
        return;
      }
      drawn = key;
      el.hidden = empty;
      if (empty) {
        el.width = el.height = 1;
        return;
      }
      const w = Math.round(size.w * dpr);
      const height = Math.round(size.h * dpr);
      if (el.width !== w || el.height !== height) {
        el.width = w;
        el.height = height;
      }
      const ctx = el.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, height);
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
      const view = { ...toWorld(camera, 0, 0), w: size.w / k, h: size.h / k };
      paint(ctx, live ? [...strokes, live] : strokes, dark ? LIGHT_INK : INKS[0], view);
      if (!chosen) {
        return;
      }
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5 / k;
      const ids = new Set(chosen.split("|"));
      for (const stroke of strokes.filter(s => ids.has(s.id))) {
        const box = inkBox(stroke);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }
    },
  };
}
