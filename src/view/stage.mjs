import { clamp } from "../core/geometry.mjs";
import { h, place } from "./dom.mjs";
import { createHud } from "./hud.mjs";

const SHEET = "chrome://browser/content/canvasea/css/index.css";

export function createStage(doc, host) {
  const groups = h(doc, "div", { class: "cv-groups" });
  const cards = h(doc, "div", { class: "cv-cards" });
  const world = h(doc, "div", { class: "cv-world" }, groups, cards);
  const marquee = h(doc, "div", { class: "cv-marquee", hidden: "" });
  const hud = createHud(doc);
  const root = h(doc, "div", { id: "canvasea", tabindex: "0", hidden: "" }, world, marquee, hud.el);
  doc.documentElement.append(h(doc, "link", { rel: "stylesheet", href: SHEET }));
  host.append(root);
  let settleTimer = 0;

  return {
    root,
    world,
    groups,
    cards,
    hud,
    size: () => {
      const { width, height } = host.getBoundingClientRect();
      return { w: width, h: height };
    },
    local(event) {
      const box = root.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    },
    setCamera({ x, y, k }) {
      world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
      world.style.setProperty("--inv", clamp(1 / k, 1, 2.2));
      let step = 28 * k;
      while (step < 18) {
        step *= 2;
      }
      root.style.backgroundSize = `${step}px ${step}px`;
      root.style.backgroundPosition = `${x}px ${y}px`;
      hud.setZoom(k);
    },
    setMarquee(rect) {
      marquee.hidden = !rect;
      if (rect) {
        place(marquee, rect);
      }
    },
    settle() {
      const win = doc.defaultView;
      world.classList.add("cv-settle");
      win.clearTimeout(settleTimer);
      settleTimer = win.setTimeout(() => world.classList.remove("cv-settle"), 500);
    },
    show() {
      root.classList.remove("cv-leaving", "cv-gone");
      root.hidden = false;
    },
    hide() {
      root.hidden = true;
    },
  };
}
