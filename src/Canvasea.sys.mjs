import { createApp } from "chrome://canvasea/content/app.mjs";
import { hookTabbrowser } from "chrome://canvasea/content/bridge/hook.mjs";
import { restored } from "chrome://canvasea/content/bridge/persist.mjs";

const apps = new WeakMap();
const BUTTON = "canvasea-button";
let widget = false;

function createButton({ CustomizableUI }) {
  if (widget) {
    return;
  }
  widget = true;
  CustomizableUI.createWidget({
    id: BUTTON,
    label: "Canvas",
    tooltiptext: "Canvas overview (Ctrl+Shift+Space)",
    defaultArea: CustomizableUI.AREA_NAVBAR,
    onCommand: event => apps.get(event.target.ownerGlobal)?.camera.toggle(),
    onCreated: node => (node.style.listStyleImage = 'url("chrome://canvasea/content/icon.svg")'),
  });
}

export const Canvasea = {
  get: win => apps.get(win),
  async init(win) {
    const root = win.document.documentElement;
    root.setAttribute("icon", "main-window");
    if (!win.toolbar.visible || root.hasAttribute("taskbartab")) {
      return;
    }
    createButton(win);
    await restored();
    if (win.closed) {
      return;
    }
    hookTabbrowser(win);
    apps.set(win, createApp(win));
  },
};
