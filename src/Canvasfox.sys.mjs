import { createApp } from "chrome://canvasfox/content/app.mjs";
import { openBoard } from "chrome://canvasfox/content/bridge/boards.mjs";
import { hookTabbrowser } from "chrome://canvasfox/content/bridge/hook.mjs";
import { restored } from "chrome://canvasfox/content/bridge/persist.mjs";
import { loadSettings } from "chrome://canvasfox/content/bridge/settings.mjs";
import { tieShortcuts } from "chrome://canvasfox/content/bridge/shortcut.mjs";
import { loadStyles } from "chrome://canvasfox/content/bridge/styles.mjs";
import { update } from "chrome://canvasfox/content/bridge/update.mjs";
import { ownCopy } from "chrome://canvasfox/content/core/brand.mjs";
import { dress } from "chrome://canvasfox/content/view/look.mjs";

const OPENING_MS = 8000;
const apps = new WeakMap();
let tied = false;
const suits = win => win.toolbar.visible && !win.document.documentElement.hasAttribute("taskbartab");
const reveal = win => win.document.documentElement.removeAttribute("cv-opening");

export const Canvasfox = {
  get: win => apps.get(win),
  prime(win) {
    if (!suits(win)) {
      return;
    }
    const root = win.document.documentElement;
    const settings = loadSettings();
    loadStyles(win);
    dress(win.document.getElementById("tabbrowser-tabbox"), settings);
    root.setAttribute("cv-tabs", settings.tabs);
    root.setAttribute("cv-opening", "");
    win.setTimeout(reveal, OPENING_MS, win);
  },
  async init(win) {
    try {
      await this.start(win);
    } finally {
      if (!win.closed) {
        reveal(win);
      }
    }
  },
  async start(win) {
    win.document.documentElement.setAttribute("icon", "main-window");
    if (!suits(win)) {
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
    loadStyles(win);
    hookTabbrowser(win);
    apps.set(win, createApp(win, board));
    if (!tied && ownCopy(Services.dirsvc.get("GreD", Ci.nsIFile).path)) {
      tied = true;
      tieShortcuts().catch(error => console.error(error));
    }
    if (loadSettings().updates) {
      update(win).catch(error => console.error(error));
    }
  },
};
