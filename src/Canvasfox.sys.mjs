import { createApp } from "chrome://canvasfox/content/app.mjs";
import { openBoard } from "chrome://canvasfox/content/bridge/boards.mjs";
import { hookTabbrowser } from "chrome://canvasfox/content/bridge/hook.mjs";
import { restored } from "chrome://canvasfox/content/bridge/persist.mjs";
import { loadSettings } from "chrome://canvasfox/content/bridge/settings.mjs";
import { update } from "chrome://canvasfox/content/bridge/update.mjs";

const apps = new WeakMap();
export const Canvasfox = {
  get: win => apps.get(win),
  async init(win) {
    const root = win.document.documentElement;
    root.setAttribute("icon", "main-window");
    if (!win.toolbar.visible || root.hasAttribute("taskbartab")) {
      return;
    }
    await restored();
    if (win.closed) {
      return;
    }
    const board = await openBoard(win);
    if (win.closed) {
      return;
    }
    hookTabbrowser(win);
    apps.set(win, createApp(win, board));
    if (loadSettings().updates) {
      update(win).catch(error => console.error(error));
    }
  },
};
