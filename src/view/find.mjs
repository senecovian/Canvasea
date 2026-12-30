import { h, setText } from "./dom.mjs";

export function createFinder(doc) {
  const input = h(doc, "input", { type: "text", placeholder: "Find a page, note or command", "aria-label": "Find a page, note or command", spellcheck: "false" });
  const list = h(doc, "div", { class: "cv-find-list", role: "listbox" });
  const el = h(doc, "div", { class: "cv-panel cv-find", role: "dialog", "aria-label": "Find", hidden: "" }, input, list);
  let index = 0;

  const mark = () => {
    [...list.children].forEach((row, i) => row.setAttribute("aria-selected", String(i === index)));
    list.children[index]?.scrollIntoView({ block: "nearest" });
  };

  return {
    el,
    input,
    get index() {
      return index;
    },
    move(step) {
      const count = list.childElementCount;
      index = count ? (index + step + count) % count : 0;
      mark();
    },
    show(entries) {
      index = 0;
      list.replaceChildren(
        ...entries.map(({ title, more, kind, icon }, i) => {
          const image = h(doc, "img", { alt: "" });
          image.setAttribute("src", icon || "chrome://global/skin/icons/defaultFavicon.svg");
          image.hidden = kind !== "Page";
          return h(doc, "div", { class: "cv-find-row", role: "option", "data-hit": i }, image, h(doc, "b", {}, title), h(doc, "span", { class: "cv-find-more" }, more ?? ""), h(doc, "span", { class: "cv-find-kind" }, kind));
        })
      );
      if (!entries.length) {
        const none = h(doc, "div", { class: "cv-find-none" });
        setText(none, "Nothing found");
        list.append(none);
      }
      mark();
    },
  };
}
