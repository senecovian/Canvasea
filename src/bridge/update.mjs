import { newer } from "../core/version.mjs";

const REPO = "senecovian/Canvasfox";
const SOURCE = {
  version: `https://raw.githubusercontent.com/${REPO}/main/src/version.txt`,
  archive: `https://codeload.github.com/${REPO}/zip/refs/heads/main`,
};
const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
let checked = false;

const get = async url => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 0) {
    throw new Error(`Canvasfox update: ${response.status} ${url}`);
  }
  return response;
};

async function extract(zip, app, staging) {
  const reader = Cc["@mozilla.org/libjar/zip-reader;1"].createInstance(Ci.nsIZipReader);
  reader.open(new FileUtils.File(zip));
  try {
    const loader = { "loader/canvasfox.cfg": ["canvasfox.cfg"], "loader/autoconfig.js": ["defaults", "pref", "canvasfox-autoconfig.js"] };
    const files = [...reader.findEntries("*")].filter(e => !e.endsWith("/")).map(e => [e, e.slice(e.indexOf("/") + 1)]);
    const code = files.filter(([, path]) => path.startsWith("src/"));
    const boot = files.filter(([, path]) => loader[path]);
    if (!code.length || boot.length !== 2) {
      throw new Error("Canvasfox update: unexpected archive");
    }
    const write = async (entry, ...names) => {
      const target = PathUtils.join(...names);
      await IOUtils.makeDirectory(PathUtils.parent(target));
      reader.extract(entry, new FileUtils.File(target));
    };
    for (const [entry, path] of code) {
      await write(entry, staging, ...path.split("/").slice(1));
    }
    await IOUtils.writeUTF8(PathUtils.join(staging, "chrome.manifest"), "content canvasfox ./\n");
    for (const [entry, path] of boot) {
      await write(entry, app, ...loader[path]);
    }
  } finally {
    reader.close();
  }
}

export async function installUpdate(current, app, source = SOURCE) {
  const version = (await (await get(source.version)).text()).trim();
  if (!newer(version, current)) {
    return null;
  }
  const staging = PathUtils.join(app, "canvasfox.download");
  const ready = PathUtils.join(app, "canvasfox.new");
  try {
    await IOUtils.remove(staging, { recursive: true, ignoreAbsent: true });
    await IOUtils.makeDirectory(staging);
  } catch {
    return { version, blocked: true };
  }
  const zip = PathUtils.join(PathUtils.tempDir, "canvasfox-update.zip");
  await IOUtils.write(zip, new Uint8Array(await (await get(source.archive)).arrayBuffer()));
  try {
    await extract(zip, app, staging);
  } finally {
    await IOUtils.remove(zip);
  }
  await IOUtils.remove(ready, { recursive: true, ignoreAbsent: true });
  await IOUtils.move(staging, ready);
  await IOUtils.writeUTF8(PathUtils.join(app, "browser", ".purgecaches"), "");
  Services.appinfo.invalidateCachesOnRestart();
  return { version };
}

export async function update(win) {
  if (checked) {
    return;
  }
  checked = true;
  const current = await (await get("chrome://canvasfox/content/version.txt")).text();
  const result = await installUpdate(current, Services.dirsvc.get("GreD", Ci.nsIFile).path);
  if (result) {
    const label = result.blocked
      ? `Canvasfox ${result.version} is out. Run the installer again to get it.`
      : `Canvasfox ${result.version} is ready. Restart to use it.`;
    const restart = { label: "Restart now", accessKey: "R", callback: () => Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart) };
    win.gNotificationBox?.appendNotification("canvasfox-update", { label, priority: win.gNotificationBox.PRIORITY_INFO_MEDIUM }, result.blocked ? [] : [restart]);
  }
}
