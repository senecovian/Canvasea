const SHEET = "chrome://canvasfox/content/css/index.css";
const dressed = new WeakSet();

export function loadStyles(win) {
  if (!dressed.has(win)) {
    win.windowUtils.loadSheetUsingURIString(SHEET, win.windowUtils.AUTHOR_SHEET);
    dressed.add(win);
  }
}
