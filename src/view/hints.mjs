import { h, setText } from "./dom.mjs";

export function createHint(doc, { dismiss, importData }) {
  const text = h(doc, "span", { class: "cv-hint-text" });
  const bring = h(doc, "button", { class: "cv-hint-import" }, "Import from another browser");
  const close = h(doc, "button", { class: "cv-hint-ok" }, "Got it");
  const el = h(doc, "div", { class: "cv-hint", role: "status", hidden: "" }, text, bring, close);
  bring.addEventListener("click", importData);
  close.addEventListener("click", dismiss);
  return {
    el,
    show(value, first) {
      el.hidden = !value;
      bring.hidden = !first;
      if (value) {
        setText(text, value);
      }
    },
  };
}
