const BRUSH = "canvasfox_brush";
const OLD_BRUSH = "canvasfox.brush";

export const loadBrush = () => Services.prefs.getStringPref(BRUSH, "") || Services.prefs.getStringPref(OLD_BRUSH, "");
export const saveBrush = brush => Services.prefs.setStringPref(BRUSH, JSON.stringify(brush));

export async function saveImage(canvas) {
  const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  const folder = await Downloads.getPreferredDownloadsDirectory();
  await IOUtils.makeDirectory(folder);
  const path = await IOUtils.createUniqueFile(folder, "canvasfox-note.png", 0o644);
  await IOUtils.write(path, new Uint8Array(await blob.arrayBuffer()));
  return path;
}
