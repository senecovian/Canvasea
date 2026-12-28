export async function snapshot(win, tab, canvas, width) {
  const windowGlobal = tab.linkedBrowser.browsingContext?.currentWindowGlobal;
  if (!windowGlobal || tab.hasAttribute("pending")) {
    return false;
  }
  const viewport = win.gBrowser.tabpanels.getBoundingClientRect().width || width;
  const scale = Math.min(win.devicePixelRatio, (width * win.devicePixelRatio) / viewport);
  try {
    const bitmap = await windowGlobal.drawSnapshot(null, scale, "rgb(255,255,255)");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close();
    return true;
  } catch {
    return false;
  }
}
