import { headBox, LABEL_PX } from "../core/view.mjs";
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
  const strip = h(doc, "span", { class: "cv-tabs" });
  const add = h(doc, "button", { class: "cv-add", "data-tab": "new", title: "New tab in this page", "aria-label": "New tab in this page", hidden: "" });
  const all = h(doc, "button", { class: "cv-all", "data-tab": "all", title: "List the tabs in this page", "aria-label": "List the tabs in this page", hidden: "" });
  let drawn = "";
  let shown = "";
  const fit = () => {
    all.hidden = strip.scrollWidth <= strip.clientWidth + 1;
  };
  const showTab = () => {
    fit();
    const now = strip.querySelector("[aria-current]");
    if (now) {
      strip.scrollLeft = now.offsetLeft - (strip.clientWidth - now.offsetWidth) / 2;
    }
  };
  new doc.defaultView.ResizeObserver(showTab).observe(strip);
  const close = h(doc, "button", { class: "cv-close", title: "Close tab", "aria-label": "Close tab" });
  const step = (value, text, hint) => h(doc, "button", { "data-zoom": value, title: hint, "aria-label": hint }, ...text);
  const level = step(0, ["100%"], "Reset page zoom");
  const zoom = h(doc, "span", { class: "cv-zoom" }, step(-1, [], "Make page smaller"), level, step(1, [], "Make page bigger"));
  const go = (value, hint) => h(doc, "button", { "data-nav": value, title: hint, "aria-label": hint });
  const back = go("back", "Back");
  const forward = go("forward", "Forward");
  const reload = go("reload", "Reload");
  const nav = h(doc, "span", { class: "cv-nav" }, back, forward, reload);
  const out = h(doc, "button", { class: "cv-out", "data-cmd": "frame" });
  const nameOut = () => {
    out.title = doc.documentElement.hasAttribute("cv-away") ? "Expand this page" : "Back to the canvas";
    out.setAttribute("aria-label", out.title);
  };
  nameOut();
  out.addEventListener("pointerenter", nameOut);
  const why = h(doc, "button", { class: "cv-why", title: "Add a note to this page (W)" });
  const editor = h(doc, "span", { class: "cv-why-edit", contenteditable: "plaintext-only", "aria-label": "Note on this page", hidden: "" });
  const shot = h(doc, "canvas", { class: "cv-shot" });
  const bigIcon = h(doc, "img", { class: "cv-ph-icon", alt: "" });
  const frame = part("cv-frame", bigIcon, shot);
  const head = part("cv-head", nav, icon, title, strip, all, add, zoom, why, editor, site, out, close);
  const shield = part("cv-shield");
  const size = part("cv-size");
  const labelIcon = h(doc, "img", { class: "cv-label-icon", alt: "" });
  const labelTitle = h(doc, "span", { class: "cv-label-title" });
  const labelWhy = h(doc, "span", { class: "cv-label-why" });
  const label = part("cv-label", labelIcon, labelTitle, labelWhy);
  const parts = [frame, label, head, shield, size];
  let editing = false;

  const editWhy = (text, done) => {
    if (editing) {
      return;
    }
    editing = true;
    why.hidden = true;
    editor.hidden = false;
    head.classList.add("cv-editing");
    editor.textContent = text;
    editor.focus();
    doc.defaultView.getSelection().selectAllChildren(editor);
    const finish = commit => {
      editing = false;
      why.hidden = false;
      editor.hidden = true;
      head.classList.remove("cv-editing");
      editor.removeEventListener("blur", onBlur);
      editor.removeEventListener("keydown", onKey);
      done(commit ? editor.textContent : null);
    };
    const onBlur = () => finish(true);
    const onKey = e => {
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        finish(e.key === "Enter");
      }
    };
    editor.addEventListener("blur", onBlur);
    editor.addEventListener("keydown", onKey);
  };

  return {
    frame,
    head,
    shield,
    size,
    shot,
    shotUrl: null,
    editWhy,
    setBox(box, z) {
      place(frame, box);
      place(shield, box);
      place(label, box);
      const small = box.w < LABEL_PX;
      label.hidden = !small;
      label.classList.toggle("cv-tiny", box.w < 90);
      head.classList.toggle("cv-small", small);
      head.classList.toggle("cv-narrow", box.w < 260);
      const top = headBox(box);
      place(head, { x: Math.round(top.x), y: Math.round(top.y), w: Math.round(top.w), h: top.h });
      place(size, { x: box.x + box.w - 12, y: box.y + box.h - 12, w: 24, h: 24 });
      for (const el of parts) {
        el.style.zIndex = z;
      }
      head.hidden = box.w < 150;
    },
    setCovered(above, body) {
      head.classList.toggle("cv-covered", above);
      label.classList.toggle("cv-covered", body);
    },
    setStack(list, on) {
      add.hidden = !on;
      head.classList.toggle("cv-stacked", list.length > 1);
      const many = list.length > 1;
      const next = many ? JSON.stringify(list.map(i => [i.id, i.title, i.icon, i.current])) : "";
      close.title = many ? `Close all ${list.length} tabs` : "Close tab";
      close.setAttribute("aria-label", close.title);
      setText(all, String(list.length));
      if (next === drawn) {
        return;
      }
      drawn = next;
      const key = `${list.length} ${list.find(i => i.current)?.id}`;
      doc.defaultView.requestAnimationFrame(key === shown ? fit : showTab);
      shown = key;
      strip.replaceChildren(
        ...(next ? list : []).map(i =>
          h(
            doc,
            "span",
            { class: "cv-tab", "data-tab": i.id, title: i.title, ...(i.current && { "aria-current": "true" }) },
            h(doc, "button", { class: "cv-tab-go" }, h(doc, "img", { src: i.icon || FALLBACK_ICON, alt: "" }), h(doc, "span", {}, i.title)),
            h(doc, "button", { class: "cv-tab-shut", title: "Close tab", "aria-label": `Close ${i.title}` })
          )
        )
      );
    },
    showTab,
    setZoom: value => setText(level, `${Math.round(value * 100)}%`),
    setInfo({ icon: src = null, title: text, url, busy, current, selected, canBack, canForward, why: reason = "" }) {
      back.disabled = !canBack;
      forward.disabled = !canForward;
      reload.toggleAttribute("data-busy", busy);
      reload.title = busy ? "Stop" : "Reload";
      reload.setAttribute("aria-label", reload.title);
      const image = src || FALLBACK_ICON;
      if (icon.getAttribute("src") !== image) {
        icon.setAttribute("src", image);
        bigIcon.setAttribute("src", image);
        labelIcon.setAttribute("src", image);
      }
      setText(title, text);
      setText(labelTitle, text);
      setText(why, reason || "Note\u2026");
      why.classList.toggle("cv-has-why", !!reason);
      setText(labelWhy, reason);
      setText(site, host(url));
      for (const el of parts) {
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
      parts.forEach(el => el.remove());
    },
  };
}
