export function warpCursor(win, { x, y }) {
  const { windowUtils } = win;
  const spot = windowUtils.toScreenRect(x, y, 0, 0);
  windowUtils.sendNativeMouseEvent(Math.round(spot.x), Math.round(spot.y), windowUtils.NATIVE_MOUSE_MESSAGE_MOVE, 0, 0, win.document.documentElement);
}
