import { linkPath } from "../core/view.mjs";

const NS = "http://www.w3.org/2000/svg";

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

  return {
    el,
    draw(pairs) {
      while (paths.childElementCount < pairs.length) {
        paths.append(make("path", { class: "cv-link", "marker-end": "url(#cv-arrow)" }));
      }
      while (paths.childElementCount > pairs.length) {
        paths.lastChild.remove();
      }
      pairs.forEach(([from, to], i) => paths.children[i].setAttribute("d", linkPath(from, to)));
    },
  };
}
