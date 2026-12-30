import { h, place } from "./dom.mjs";

const NS = "http://www.w3.org/2000/svg";
const PUFFS = 10;

export function createGhost(doc, { title, why, seconds, restore, dismiss, hold }) {
  const shape = (tag, attrs) => {
    const el = doc.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) {
      el.setAttribute(name, value);
    }
    return el;
  };
  const outline = shape("svg", { class: "cv-ghost-outline" });
  outline.append(shape("rect", { x: 1, y: 1, rx: 10 }));
  const ring = shape("svg", { class: "cv-ghost-ring", viewBox: "0 0 24 24" });
  ring.append(shape("circle", { cx: 12, cy: 12, r: 9 }), shape("circle", { cx: 12, cy: 12, r: 9, pathLength: 100 }));
  const back = h(doc, "button", { class: "cv-ghost-restore" }, "Restore");
  const close = h(doc, "button", { class: "cv-ghost-dismiss", title: "Dismiss", "aria-label": "Dismiss" }, "\u2715");
  const name = h(doc, "span", { class: "cv-ghost-title" }, title);
  const reason = h(doc, "span", { class: "cv-ghost-why" }, why ?? "");
  const puffs = h(doc, "span", { class: "cv-puffs", "aria-hidden": "true" });
  for (let i = 0; i < PUFFS; i++) {
    const puff = h(doc, "i");
    puff.style.setProperty("--cv-turn", `${(360 / PUFFS) * i}deg`);
    puffs.append(puff);
  }
  const prompt = h(doc, "div", { class: "cv-ghost", role: "group", "aria-label": `Closed ${title}` }, ring, h(doc, "span", { class: "cv-ghost-text" }, name, reason), back, close, puffs);
  prompt.style.setProperty("--cv-life", `${seconds}s`);
  back.addEventListener("click", restore);
  close.addEventListener("click", dismiss);
  const held = on => () => {
    prompt.classList.toggle("cv-paused", on);
    hold(on);
  };
  prompt.addEventListener("pointerenter", held(true));
  prompt.addEventListener("pointerleave", held(false));

  return {
    outline,
    prompt,
    place(box, spot, shown) {
      place(outline, box);
      prompt.hidden = !shown;
      prompt.style.translate = `calc(${spot.x}px - 50%) calc(${spot.y}px - 50%)`;
    },
    poof() {
      outline.classList.add("cv-poof");
      prompt.classList.add("cv-poof");
    },
    remove() {
      outline.remove();
      prompt.remove();
    },
  };
}
