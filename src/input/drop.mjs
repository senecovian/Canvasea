import { readDrop } from "../bridge/clipboard.mjs";

const TAKEN = ["Files", "text/uri-list", "text/plain"];

export function attachDrop(app) {
  const { host } = app.stage;

  const wanted = event =>
    event.target.closest?.("#canvasfox, #canvasfox-top") &&
    !event.target.closest("textarea, input") &&
    !event.dataTransfer.types.includes("application/x-moz-tabbrowser-tab") &&
    TAKEN.some(type => event.dataTransfer.types.includes(type));

  host.addEventListener("dragover", event => {
    if (wanted(event)) {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "copy";
    }
  });

  host.addEventListener("drop", event => {
    if (wanted(event)) {
      event.preventDefault();
      event.stopPropagation();
      app.commands.insert({ ...readDrop(event.dataTransfer), dropped: true }, app.stage.local(event));
    }
  });
}
