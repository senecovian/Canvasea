import { createApp } from "chrome://browser/content/canvasea/app.mjs";
import { restored } from "chrome://browser/content/canvasea/bridge/persist.mjs";

const { CustomizableUI } = ChromeUtils.importESModule(
  "moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs"
);

const apps = new WeakMap();
const BUTTON = "canvasea-button";
let widget = false;

function createButton() {
  if (widget) {
    return;
  }
  widget = true;
  CustomizableUI.createWidget({
    id: BUTTON,
    label: "Canvas",
    tooltiptext: "Show canvas (Ctrl+Shift+Space)",
    defaultArea: CustomizableUI.AREA_NAVBAR,
    onCommand: event => apps.get(event.target.ownerGlobal)?.toggle(),
    onCreated: node => (node.style.listStyleImage = 'url("chrome://browser/content/canvasea/icon.svg")'),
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
    createButton();
    await restored();
    if (win.closed) {
      return;
    }
    const app = createApp(win);
    apps.set(win, app);
    if (Services.prefs.getBoolPref("canvasea.openOnStartup", false)) {
      app.transition.open();
    }
  },
};
