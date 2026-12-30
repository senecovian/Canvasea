import { contains } from "../core/geometry.mjs";
import { linkMid, linkPath } from "../core/view.mjs";
import { h, setText } from "./dom.mjs";

const NS = "http://www.w3.org/2000/svg";
const TAG = { min: 130, max: 220, spill: 70, lift: 8 };

export function createLinks(doc) {
  const make = (tag, attrs) => {
    const el = doc.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) {
      el.setAttribute(name, value);
    }
    return el;
  };
  const head = make("marker", { id: "cv-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 9, markerHeight: 9, orient: "auto" });
  head.append(make("path", { d: "M1 1L9 5L1 9", class: "cv-arrowhead" }));
  const defs = make("defs", {});
  defs.append(head);
  const paths = make("g", {});
  const el = make("svg", { class: "cv-links" });
  el.append(defs, paths);
  const tags = h(doc, "div", { class: "cv-tags" });

  const match = (parent, count, create) => {
    while (parent.childElementCount < count) {
      parent.append(create());
    }
    while (parent.childElementCount > count) {
      parent.lastChild.remove();
    }
  };

  return {
    el,
    tags,
    draw(pairs, names = [], gapped = 0, pages = []) {
      match(paths, pairs.length, () => make("path", { class: "cv-link", "marker-end": "url(#cv-arrow)" }));
      match(tags, pairs.length, () => h(doc, "div", { class: "cv-tag", hidden: "" }));
      pairs.forEach(([from, to], i) => {
        paths.children[i].setAttribute("d", linkPath(from, to));
        paths.children[i].classList.toggle("cv-gapped", i >= pairs.length - gapped);
        const tag = tags.children[i];
        const { x, y, gap } = linkMid(from, to);
        tag.hidden = !names[i] || pages.some(p => contains(p, x, y));
        if (!tag.hidden) {
          setText(tag, names[i]);
          tag.style.translate = gap === Infinity ? `calc(${x}px - 50%) calc(${y}px - 50%)` : `calc(${x}px - 50%) calc(${y - TAG.lift}px - 100%)`;
          tag.style.maxWidth = `${Math.min(TAG.max, Math.max(TAG.min, gap + TAG.spill))}px`;
        }
      });
    },
  };
}
