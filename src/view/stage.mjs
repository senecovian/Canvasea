import { barHeight } from "../core/toolbar.mjs";
import { INTERACT_K, project } from "../core/view.mjs";
import { h, place } from "./dom.mjs";
import { createAbout } from "./about.mjs";
import { createFinder } from "./find.mjs";
import { createHelp } from "./help.mjs";
import { createHud } from "./hud.mjs";
import { createLinks } from "./links.mjs";
import { dress, system } from "./look.mjs";
import { createMinimap } from "./minimap.mjs";
import { createNewsPanel } from "./news.mjs";
import { createSettingsPanel } from "./settings.mjs";
import { createSheet } from "./sheet.mjs";
import { createToast } from "./toast.mjs";

const GRID_CELLS = 8;

export function createStage(doc, host) {
  const layer = name => h(doc, "div", { class: `cv-${name}` });
  const dots = layer("dots");
  const groups = layer("groups");
  const frames = layer("frames");
  const links = createLinks(doc);
  const sheet = createSheet(doc);
  const marquee = h(doc, "div", { class: "cv-marquee", hidden: "" });
  const ghosts = layer("ghosts");
  const prompts = layer("prompts");
  const under = h(doc, "div", { id: "canvasfox", tabindex: "0" }, dots, groups, sheet.el, links.el, ghosts, frames, marquee);
  const cards = layer("cards");
  const notes = layer("notes");
  const guides = layer("guides");
  const hud = createHud(doc);
  const panel = createSettingsPanel(doc);
  const help = createHelp(doc);
  const finder = createFinder(doc);
  const map = createMinimap(doc);
  const toast = createToast(doc);
  const news = createNewsPanel(doc);
  const about = createAbout(doc);
  const popups = { settings: panel, help, find: finder, news, about };
  const over = h(doc, "div", { id: "canvasfox-top" }, cards, links.tags, links.tip, notes, guides, map.el, prompts, toast.el, panel.el, help.el, finder.el, news.el, about.el, hud.el);
  doc.documentElement.setAttribute("canvasfox", "");
  host.prepend(under);
  host.append(over);
  host.addEventListener("click", event => event.button > 0 && (under.contains(event.target) || over.contains(event.target)) && event.stopImmediatePropagation(), true);
  let popup = null;
  let look = null;
  system(doc.defaultView).addEventListener("change", () => dress(host, look));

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
    news,
    about,
    get popup() {
      return popup;
    },
    show(name) {
      popup = name === popup ? null : name;
      for (const [key, { el }] of Object.entries(popups)) {
        el.hidden = key !== popup;
      }
      host.classList.toggle("cv-open", !!popup);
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
    refit: hud.fit,
    dark: () => host.hasAttribute("cv-dark"),
    setLook(settings) {
      look = settings;
      dress(host, look);
      host.setAttribute("cv-bar", look.toolbarPlace);
      host.setAttribute("cv-nav", look.pageButtons);
      host.style.setProperty("--cv-bar", `${barHeight(look)}px`);
      hud.update(look);
    },
    setCamera({ x, y, k }, toolbar, browsing) {
      doc.documentElement.toggleAttribute("cv-away", !browsing);
      let step = 32 * k;
      while (step < 18) {
        step *= 2;
      }
      dots.style.backgroundSize = `${step * GRID_CELLS}px ${step * GRID_CELLS}px`;
      dots.style.backgroundPosition = `${Math.round(x)}px ${Math.round(y)}px`;
      host.classList.toggle("cv-far", k < INTERACT_K);
      const full = Math.abs(k - 1) < 0.001;
      host.classList.toggle("cv-full", full);
      host.classList.toggle("cv-tuck", toolbar === "hide" || (toolbar === "auto" && full));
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
