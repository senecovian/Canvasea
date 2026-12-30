import { h, setText } from "./dom.mjs";

const SHOW_MS = 8000;

export function createToast(doc) {
  const win = doc.defaultView;
  const text = h(doc, "span", {});
  const button = h(doc, "button", {});
  const el = h(doc, "div", { class: "cv-toast", role: "status", hidden: "" }, text, button);
  let timer = 0;
  let run = null;

  const close = () => {
    win.clearTimeout(timer);
    el.hidden = true;
    run = null;
  };
  button.addEventListener("click", () => {
    const action = run;
    close();
    action?.();
  });

  return {
    el,
    close,
    show(message, label, action) {
      win.clearTimeout(timer);
      timer = win.setTimeout(close, SHOW_MS);
      setText(text, message);
      setText(button, label ?? "");
      button.hidden = !action;
      run = action ?? null;
      el.hidden = false;
    },
  };
}
