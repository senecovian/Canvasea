import { readDrop } from "../bridge/clipboard.mjs";

const TAKEN = ["Files", "text/uri-list", "text/plain"];

export function attachDrop(app) {
  const { host } = app.stage;

  const wanted = event =>
    event.target.closest?.("#canvasfox, #canvasfox-top") &&
    !event.target.closest("textarea, input") &&
    !event.dataTransfer.types.includes("application/x-moz-tabbrowser-tab") &&
    TAKEN.some(type => event.dataTransfer.types.includes(type));

  let marked = null;

  const headAt = event => {
    const { pageTabs, dropLinks } = app.settings;
    return pageTabs && dropLinks === "tab" && event.dataTransfer.types.includes("text/uri-list") ? event.target.closest(".cv-head") : null;
  };

  const mark = head => {
    if (head !== marked) {
      marked?.classList.remove("cv-target");
      head?.classList.add("cv-target");
      marked = head;
    }
  };

  host.addEventListener("dragleave", event => marked && !marked.contains(event.relatedTarget) && mark(null));
  app.win.addEventListener("dragend", () => mark(null), true);

  host.addEventListener("dragover", event => {
    mark(wanted(event) ? headAt(event) : null);
    if (wanted(event)) {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "copy";
    }
  });

  host.addEventListener("drop", event => {
    mark(null);
    if (wanted(event)) {
      const head = headAt(event);
      event.preventDefault();
      event.stopPropagation();
      app.commands.insert({ ...readDrop(event.dataTransfer), dropped: true, onto: head ? Number(head.dataset.id) : null }, app.stage.local(event));
    }
  });
}
