import { LABEL_PX } from "../core/view.mjs";
import { h, place, setText } from "./dom.mjs";

const FALLBACK_ICON = "chrome://global/skin/icons/defaultFavicon.svg";

const host = url => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export function createCard(doc, id) {
  const part = (cls, ...kids) => h(doc, "div", { class: cls, "data-id": id }, ...kids);
  const icon = h(doc, "img", { class: "cv-icon", alt: "" });
  const title = h(doc, "span", { class: "cv-title" });
  const site = h(doc, "span", { class: "cv-site" });
  const close = h(doc, "button", { class: "cv-close", title: "Close tab", "aria-label": "Close tab" });
  const step = (value, text, hint) => h(doc, "button", { "data-zoom": value, title: hint, "aria-label": hint }, ...text);
  const level = step(0, ["100%"], "Reset page zoom");
  const zoom = h(doc, "span", { class: "cv-zoom" }, step(-1, [], "Make page smaller"), level, step(1, [], "Make page bigger"));
  const shot = h(doc, "canvas", { class: "cv-shot" });
  const bigIcon = h(doc, "img", { class: "cv-ph-icon", alt: "" });
  const frame = part("cv-frame", bigIcon, shot);
  const head = part("cv-head", icon, title, site, zoom, close);
  const shield = part("cv-shield");
  const size = part("cv-size");
  const labelIcon = h(doc, "img", { class: "cv-label-icon", alt: "" });
  const labelTitle = h(doc, "span", { class: "cv-label-title" });
  const label = part("cv-label", labelIcon, labelTitle);
  const all = [frame, label, head, shield, size];

  return {
    frame,
    head,
    shield,
    size,
    shot,
    shotUrl: null,
    setBox(box, z) {
      place(frame, box);
      place(shield, box);
      place(label, box);
      const small = box.w < LABEL_PX;
      label.hidden = !small;
      label.classList.toggle("cv-tiny", box.w < 90);
      head.classList.toggle("cv-small", small);
      place(head, { x: Math.round(box.x), y: Math.round(box.y) - 30, w: Math.round(box.w), h: 26 });
      place(size, { x: box.x + box.w - 12, y: box.y + box.h - 12, w: 24, h: 24 });
      for (const el of all) {
        el.style.zIndex = z;
      }
      head.hidden = box.w < 150;
    },
    setZoom: value => setText(level, `${Math.round(value * 100)}%`),
    setInfo({ icon: src = null, title: text, url, busy, current, selected }) {
      const image = src || FALLBACK_ICON;
      if (icon.getAttribute("src") !== image) {
        icon.setAttribute("src", image);
        bigIcon.setAttribute("src", image);
        labelIcon.setAttribute("src", image);
      }
      setText(title, text);
      setText(labelTitle, text);
      setText(site, host(url));
      for (const el of all) {
        el.classList.toggle("cv-busy", busy);
        el.classList.toggle("cv-current", current);
        el.classList.toggle("cv-selected", selected);
      }
    },
    mount(under, over) {
      under.append(frame);
      over.append(label, shield, head, size);
    },
    remove() {
      all.forEach(el => el.remove());
    },
  };
}
