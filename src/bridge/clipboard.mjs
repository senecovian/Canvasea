import { isImage } from "./boards.mjs";

const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");

export const copyText = text => Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(text);

export async function readClipboard(win) {
  for (const item of await win.navigator.clipboard.read()) {
    const type = item.types.find(isImage);
    if (type) {
      return { image: await item.getType(type) };
    }
    if (item.types.includes("text/plain")) {
      return { text: await (await item.getType("text/plain")).text() };
    }
  }
  return {};
}

export function readDrop(transfer) {
  const images = [...transfer.files].filter(file => isImage(file.type));
  if (images.length) {
    return { images };
  }
  const link = transfer.getData("text/uri-list").split(/\r?\n/).find(line => line && !line.startsWith("#"));
  return { text: link || transfer.getData("text/plain") };
}

export const reveal = path => new FileUtils.File(path).reveal();
