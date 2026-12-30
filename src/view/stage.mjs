import { INTERACT_K } from "../core/view.mjs";
import { h, place } from "./dom.mjs";
import { createHud } from "./hud.mjs";
import { createLinks } from "./links.mjs";
import { createSettingsPanel } from "./settings.mjs";
import { createSheet } from "./sheet.mjs";

const SHEET = "chrome://canvasfox/content/css/index.css";

export function createStage(doc, host) {
  const groups = h(doc, "div", { class: "cv-groups" });
  const frames = h(doc, "div", { class: "cv-frames" });
  const links = createLinks(doc);
  const sheet = createSheet(doc);
  const marquee = h(doc, "div", { class: "cv-marquee", hidden: "" });
  const under = h(doc, "div", { id: "canvasfox", tabindex: "0" }, groups, sheet.el, links.el, frames, marquee);
  const cards = h(doc, "div", { class: "cv-cards" });
  const notes = h(doc, "div", { class: "cv-notes" });
  const hud = createHud(doc);
  const panel = createSettingsPanel(doc);
  const over = h(doc, "div", { id: "canvasfox-top" }, cards, notes, panel.el, hud.el);
  doc.documentElement.append(h(doc, "link", { rel: "stylesheet", href: SHEET }));
  doc.documentElement.setAttribute("canvasfox", "");
  host.prepend(under);
  host.append(over);

  return {
    host,
    under,
    over,
    groups,
    frames,
    cards,
    notes,
    links,
    sheet,
    hud,
    panel,
    size() {
      const { width, height } = host.getBoundingClientRect();
      return { w: width || 1280, h: height || 800 };
    },
    local(event) {
      const box = host.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    },
    setCamera({ x, y, k }, toolbar, browsing) {
      doc.documentElement.toggleAttribute("cv-away", !browsing);
      let step = 32 * k;
      while (step < 18) {
        step *= 2;
      }
      under.style.backgroundSize = `${step}px ${step}px, 100% 100%`;
      under.style.backgroundPosition = `${x}px ${y}px, 0 0`;
      host.classList.toggle("cv-far", k < INTERACT_K);
      host.classList.toggle("cv-tuck", toolbar === "hide" || (toolbar === "auto" && Math.abs(k - 1) < 0.001));
      hud.setZoom(k);
    },
    setTabBar: mode => doc.documentElement.setAttribute("cv-tabs", mode),
    setMarquee(rect) {
      marquee.hidden = !rect;
      if (rect) {
        place(marquee, rect);
      }
    },
  };
}
