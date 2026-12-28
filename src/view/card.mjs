import { h, place, setText } from "./dom.mjs";

const FALLBACK_ICON = "chrome://global/skin/icons/defaultFavicon.svg";

const host = url => {
  try {
    return new URL(url).host.replace(/^www\./, "") || url;
  } catch {
    return url;
  }
};

export function createCard(doc, id) {
  const icon = h(doc, "img", { class: "cv-icon", alt: "" });
  const title = h(doc, "span", { class: "cv-title" });
  const close = h(doc, "button", { class: "cv-close", title: "Close tab", "aria-label": "Close tab" });
  const shot = h(doc, "canvas", { class: "cv-shot" });
  const bigIcon = h(doc, "img", { class: "cv-ph-icon", alt: "" });
  const site = h(doc, "span", { class: "cv-ph-host" });
  const el = h(
    doc,
    "div",
    { class: "cv-card", "data-id": id },
    h(doc, "div", { class: "cv-head" }, icon, title, close),
    h(doc, "div", { class: "cv-body" }, h(doc, "div", { class: "cv-ph" }, bigIcon, site), shot),
    h(doc, "div", { class: "cv-size" })
  );
  let shotUrl = null;

  return {
    el,
    shot,
    setRect(rect) {
      place(el, rect);
      el.style.zIndex = rect.z;
    },
    setInfo(info) {
      const src = info.icon || FALLBACK_ICON;
      if (icon.getAttribute("src") !== src) {
        icon.setAttribute("src", src);
        bigIcon.setAttribute("src", src);
      }
      setText(title, info.title);
      setText(site, host(info.url));
      if (shotUrl !== null && shotUrl !== info.url) {
        el.classList.remove("cv-has-shot");
      }
      el.classList.toggle("cv-busy", info.busy);
      el.classList.toggle("cv-current", info.current);
      el.classList.toggle("cv-selected", info.selected);
    },
    markShot(url) {
      shotUrl = url;
      el.classList.add("cv-has-shot");
    },
  };
}
