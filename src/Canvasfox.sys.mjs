import { createApp } from "chrome://canvasfox/content/app.mjs";
import { hookTabbrowser } from "chrome://canvasfox/content/bridge/hook.mjs";
import { restored } from "chrome://canvasfox/content/bridge/persist.mjs";
import { loadSettings } from "chrome://canvasfox/content/bridge/settings.mjs";
import { update } from "chrome://canvasfox/content/bridge/update.mjs";

const apps = new WeakMap();
const BUTTON = "canvasfox-button";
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
    onCreated: node => (node.style.listStyleImage = 'url("chrome://canvasfox/content/icon.svg")'),
  });
}

export const Canvasfox = {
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
    if (loadSettings().updates) {
      update(win).catch(error => console.error(error));
    }
  },
};
