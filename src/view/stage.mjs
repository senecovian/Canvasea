import { INTERACT_K, project } from "../core/view.mjs";
import { h, place } from "./dom.mjs";
import { createFinder } from "./find.mjs";
import { createHelp } from "./help.mjs";
import { createHud } from "./hud.mjs";
import { createLinks } from "./links.mjs";
import { createMinimap } from "./minimap.mjs";
import { createSettingsPanel } from "./settings.mjs";
import { createSheet } from "./sheet.mjs";
import { createToast } from "./toast.mjs";

const SHEET = "chrome://canvasfox/content/css/index.css";
const EDGE = 10;

export function createStage(doc, host) {
  const layer = name => h(doc, "div", { class: `cv-${name}` });
  const groups = layer("groups");
  const frames = layer("frames");
  const links = createLinks(doc);
  const sheet = createSheet(doc);
  const marquee = h(doc, "div", { class: "cv-marquee", hidden: "" });
  const ghosts = layer("ghosts");
  const prompts = layer("prompts");
  const under = h(doc, "div", { id: "canvasfox", tabindex: "0" }, groups, sheet.el, links.el, ghosts, frames, marquee);
  const cards = layer("cards");
  const notes = layer("notes");
  const guides = layer("guides");
  const hud = createHud(doc);
  const panel = createSettingsPanel(doc);
  const help = createHelp(doc);
  const finder = createFinder(doc);
  const map = createMinimap(doc);
  const toast = createToast(doc);
  const popups = { settings: panel, help, find: finder };
  const over = h(doc, "div", { id: "canvasfox-top" }, cards, links.tags, notes, guides, map.el, prompts, toast.el, panel.el, help.el, finder.el, hud.el);
  doc.documentElement.append(h(doc, "link", { rel: "stylesheet", href: SHEET }));
  doc.documentElement.setAttribute("canvasfox", "");
  host.prepend(under);
  host.append(over);
  let popup = null;
  const system = doc.defaultView.matchMedia("(prefers-color-scheme: dark)");
  let theme = "auto";
  const shade = () => host.toggleAttribute("cv-dark", theme === "dark" || (theme === "auto" && system.matches));
  system.addEventListener("change", shade);
  const anchor = () => {
    if (popup !== "settings") {
      return;
    }
    const box = host.getBoundingClientRect();
    const button = hud.el.querySelector('[data-cmd="settings"]').getBoundingClientRect();
    const width = panel.el.offsetWidth;
    const left = button.x + button.width / 2 - box.x - width / 2;
    panel.el.style.left = `${Math.round(Math.max(EDGE, Math.min(left, box.width - width - EDGE)))}px`;
  };
  doc.defaultView.addEventListener("resize", anchor);

  return {
    host,
    under,
    over,
    groups,
    frames,
    cards,
    notes,
    links,
    ghosts,
    prompts,
    sheet,
    hud,
    panel,
    help,
    finder,
    map,
    toast,
    get popup() {
      return popup;
    },
    show(name) {
      popup = name === popup ? null : name;
      for (const [key, { el }] of Object.entries(popups)) {
        el.hidden = key !== popup;
      }
      host.classList.toggle("cv-open", !!popup);
      anchor();
      return popup === name;
    },
    size() {
      const { width, height } = host.getBoundingClientRect();
      return { w: width || 1280, h: height || 800 };
    },
    local(event) {
      const box = host.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    },
    dark: () => host.hasAttribute("cv-dark"),
    setLook({ backdrop, grid, accent, theme: chosen }) {
      theme = chosen;
      shade();
      host.setAttribute("cv-backdrop", backdrop);
      host.setAttribute("cv-grid", grid);
      host.style.setProperty("--cv-accent", accent);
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
    setGuides(camera, lines) {
      guides.replaceChildren(
        ...lines.map(line => {
          const el = h(doc, "div", { class: "cv-guide" });
          const box = project(camera, line);
          place(el, { ...box, w: Math.max(1, box.w), h: Math.max(1, box.h) });
          return el;
        })
      );
    },
  };
}
