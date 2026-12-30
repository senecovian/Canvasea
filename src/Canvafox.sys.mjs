import { createApp } from "chrome://canvafox/content/app.mjs";
import { hookTabbrowser } from "chrome://canvafox/content/bridge/hook.mjs";
import { restored } from "chrome://canvafox/content/bridge/persist.mjs";
import { loadSettings } from "chrome://canvafox/content/bridge/settings.mjs";
import { update } from "chrome://canvafox/content/bridge/update.mjs";

const apps = new WeakMap();
const BUTTON = "canvafox-button";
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
    onCreated: node => (node.style.listStyleImage = 'url("chrome://canvafox/content/icon.svg")'),
  });
}

export const Canvafox = {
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
