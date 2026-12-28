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
  const shot = h(doc, "canvas", { class: "cv-shot" });
  const bigIcon = h(doc, "img", { class: "cv-ph-icon", alt: "" });
  const frame = part("cv-frame", bigIcon, shot);
  const head = part("cv-head", icon, title, site, close);
  const shield = part("cv-shield");
  const size = part("cv-size");
  const all = [frame, head, shield, size];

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
      place(head, { x: box.x, y: box.y - 30, w: box.w, h: 26 });
      place(size, { x: box.x + box.w - 12, y: box.y + box.h - 12, w: 24, h: 24 });
      for (const el of all) {
        el.style.zIndex = z;
      }
      head.hidden = box.w < 150;
    },
    setInfo({ icon: src = null, title: text, url, busy, current, selected }) {
      const image = src || FALLBACK_ICON;
      if (icon.getAttribute("src") !== image) {
        icon.setAttribute("src", image);
        bigIcon.setAttribute("src", image);
      }
      setText(title, text);
      setText(site, host(url));
      for (const el of all) {
        el.classList.toggle("cv-busy", busy);
        el.classList.toggle("cv-current", current);
        el.classList.toggle("cv-selected", selected);
      }
    },
    mount(under, over) {
      under.append(frame);
      over.append(shield, head, size);
    },
    remove() {
      all.forEach(el => el.remove());
    },
  };
}
