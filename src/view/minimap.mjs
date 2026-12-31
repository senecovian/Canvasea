import { bounds, clamp } from "../core/geometry.mjs";
import { h } from "./dom.mjs";

const W = 200;
const H = 130;
const PAD = 8;

export function createMinimap(doc) {
  const win = doc.defaultView;
  const canvas = h(doc, "canvas", {});
  const el = h(doc, "div", { class: "cv-map", title: "Click or drag to move around", hidden: "" }, canvas);
  let scale = null;
  let held = false;

  return {
    el,
    toWorld(event) {
      const box = canvas.getBoundingClientRect();
      return { x: (clamp(event.clientX - box.left, 0, W) - scale.x) / scale.k, y: (clamp(event.clientY - box.top, 0, H) - scale.y) / scale.k };
    },
    hold(on) {
      held = on;
    },
    draw(items, view) {
      const content = items && bounds(items.map(i => i.rect));
      el.hidden = !content || (!held && content.x >= view.x && content.y >= view.y && content.x + content.w <= view.x + view.w && content.y + content.h <= view.y + view.h);
      if (el.hidden) {
        return;
      }
      if (!held) {
        const all = bounds([content, view]);
        const fit = Math.min((W - PAD * 2) / all.w, (H - PAD * 2) / all.h);
        scale = { k: fit, x: (W - all.w * fit) / 2 - all.x * fit, y: (H - all.h * fit) / 2 - all.y * fit };
      }
      const { k } = scale;
      const dpr = win.devicePixelRatio;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const ctx = canvas.getContext("2d");
      const style = win.getComputedStyle(el);
      const colors = { page: style.getPropertyValue("--cv-dim"), note: "#f5c518", ink: style.getPropertyValue("--cv-link"), current: style.getPropertyValue("--cv-accent") };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const box = r => [r.x * k + scale.x, r.y * k + scale.y, Math.max(2, r.w * k), Math.max(2, r.h * k)];
      for (const { kind, current, rect } of [...items.filter(i => i.kind === "ink"), ...items.filter(i => i.kind !== "ink")]) {
        ctx.globalAlpha = kind === "ink" ? 0.5 : 0.85;
        ctx.fillStyle = current ? colors.current : colors[kind];
        ctx.fillRect(...box(rect));
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.current;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(...box(view));
    },
  };
}
