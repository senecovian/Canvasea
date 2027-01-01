import { h, setText } from "./dom.mjs";

export function createNewsPanel(doc) {
  const title = h(doc, "h2", {});
  const body = h(doc, "div", { class: "cv-news-body" });
  const no = h(doc, "button", { class: "cv-wide", "data-answer": "no" });
  const yes = h(doc, "button", { class: "cv-wide cv-primary", "data-answer": "yes" });
  const el = h(doc, "div", { class: "cv-panel cv-news", role: "dialog", "aria-label": "Canvasfox changes", hidden: "" }, title, body, h(doc, "div", { class: "cv-news-answers" }, no, yes));

  const release = ({ version, lines }) => [
    h(doc, "h3", {}, version),
    ...lines.map(({ head, text }) => h(doc, head ? "h4" : "li", {}, text)),
  ];

  return {
    el,
    fill({ title: heading, list, yes: accept, no: refuse }) {
      setText(title, heading);
      body.replaceChildren(...(list.length ? list.flatMap(release) : [h(doc, "p", {}, "No notes for this version.")]));
      setText(yes, accept);
      setText(no, refuse ?? "");
      no.hidden = !refuse;
    },
  };
}
