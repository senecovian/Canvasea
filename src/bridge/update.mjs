import { checksumFor } from "../core/checksum.mjs";
import { newer } from "../core/version.mjs";
import { loadSettings } from "./settings.mjs";

const API = "https://api.github.com/repos/senecovian/Canvasea/releases/latest";
const ASSET = "canvasea-files.zip";
const SUMS = "SHA256SUMS.txt";
let checked = false;
const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");

async function extract(archive, app) {
  const reader = Cc["@mozilla.org/libjar/zip-reader;1"].createInstance(Ci.nsIZipReader);
  reader.open(new FileUtils.File(archive));
  try {
    for (const entry of reader.findEntries("*")) {
      if (entry.endsWith("/")) {
        continue;
      }
      const names = entry.split("/");
      if (names[0] === "canvasea") {
        names[0] = "canvasea.new";
      }
      const target = PathUtils.join(app, ...names);
      await IOUtils.makeDirectory(PathUtils.parent(target));
      reader.extract(entry, new FileUtils.File(target));
    }
  } finally {
    reader.close();
  }
}

export async function update() {
  if (checked || !loadSettings().updates) {
    return null;
  }
  checked = true;
  const current = Services.prefs.getStringPref("canvasea.version", "");
  const release = await (await fetch(API)).json();
  const asset = release.assets?.find(a => a.name === ASSET);
  const sums = release.assets?.find(a => a.name === SUMS);
  if (!current || !asset || !sums || !newer(release.tag_name, current)) {
    return null;
  }
  const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
  const archive = PathUtils.join(PathUtils.tempDir, ASSET);
  const response = await fetch(asset.browser_download_url);
  if (!response.ok) {
    return null;
  }
  await IOUtils.write(archive, new Uint8Array(await response.arrayBuffer()));
  const expected = checksumFor(await (await fetch(sums.browser_download_url)).text(), ASSET);
  if (!expected || (await IOUtils.computeHexDigest(archive, "sha256")) !== expected) {
    await IOUtils.remove(archive);
    throw new Error("Canvasea: update checksum mismatch");
  }
  await IOUtils.remove(PathUtils.join(app, "canvasea.new"), { recursive: true, ignoreAbsent: true });
  await extract(archive, app);
  await IOUtils.remove(archive);
  Services.appinfo.invalidateCachesOnRestart();
  return release.tag_name;
}
