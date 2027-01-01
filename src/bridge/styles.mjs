const SHEET = "chrome://canvasfox/content/css/index.css";
const dressed = new WeakSet();

const STILL = 1;
const CALM_MS = 250;

export function createCalm(win) {
  const { windowUtils } = win;
  let timer = 0;
  let usual = null;
  return () => {
    usual ??= windowUtils.imageAnimationMode;
    windowUtils.imageAnimationMode = STILL;
    win.clearTimeout(timer);
    timer = win.setTimeout(() => {
      windowUtils.imageAnimationMode = usual;
      usual = null;
    }, CALM_MS);
  };
}

export function loadStyles(win) {
  if (!dressed.has(win)) {
    win.windowUtils.loadSheetUsingURIString(SHEET, win.windowUtils.AUTHOR_SHEET);
    dressed.add(win);
  }
}
