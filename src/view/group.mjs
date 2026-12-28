import { h, place, setText } from "./dom.mjs";

export function createGroup(doc, id) {
  const dot = h(doc, "button", { class: "cv-dot", title: "Change color", "aria-label": "Change color" });
  const name = h(doc, "span", { class: "cv-group-name" });
  const count = h(doc, "span", { class: "cv-group-count" });
  const el = h(
    doc,
    "div",
    { class: "cv-group", "data-group": id },
    h(doc, "div", { class: "cv-group-head" }, dot, name, count)
  );
  let editing = false;

  return {
    el,
    setRect: rect => place(el, rect),
    setInfo({ label, color, members }) {
      el.dataset.color = color;
      setText(count, String(members.length));
      if (!editing) {
        setText(name, label || "Untitled");
      }
    },
    rename(done) {
      if (editing) {
        return;
      }
      editing = true;
      const before = name.textContent;
      name.contentEditable = "plaintext-only";
      name.focus();
      doc.defaultView.getSelection().selectAllChildren(name);
      const finish = commit => {
        editing = false;
        name.contentEditable = "false";
        name.removeEventListener("blur", onBlur);
        name.removeEventListener("keydown", onKey);
        const text = name.textContent.trim();
        if (!commit) {
          name.textContent = before;
        }
        done(commit ? text : null);
      };
      const onBlur = () => finish(true);
      const onKey = e => {
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          finish(e.key === "Enter");
        }
      };
      name.addEventListener("blur", onBlur);
      name.addEventListener("keydown", onKey);
    },
  };
}
