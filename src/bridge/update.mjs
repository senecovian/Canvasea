import { newer } from "../core/version.mjs";

const REPO = "senecovian/Canvasfox";
const SOURCE = {
  version: `https://raw.githubusercontent.com/${REPO}/main/src/version.txt`,
  archive: `https://codeload.github.com/${REPO}/zip/refs/heads/main`,
};
const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
let checked = false;
let looking = null;
let ready = null;

const get = async url => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 0) {
    throw new Error(`Canvasfox update: ${response.status} ${url}`);
  }
  return response;
};

async function unlock(path) {
  if (!(await IOUtils.exists(path))) {
    return;
  }
  const folder = (await IOUtils.stat(path)).type === "directory";
  await IOUtils.setPermissions(path, folder ? 0o755 : 0o644, false);
  for (const child of folder ? await IOUtils.getChildren(path) : []) {
    await unlock(child);
  }
}

const discard = async path => {
  await unlock(path);
  await IOUtils.remove(path, { recursive: true, ignoreAbsent: true });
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
      await unlock(target);
      reader.extract(entry, new FileUtils.File(target));
      await IOUtils.setPermissions(target, 0o644, false);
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
    await discard(staging);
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
  await discard(ready);
  await IOUtils.move(staging, ready);
  await IOUtils.writeUTF8(PathUtils.join(app, "browser", ".purgecaches"), "");
  Services.appinfo.invalidateCachesOnRestart();
  return { version };
}

export const restart = () => Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart);

async function look(source) {
  const current = (await (await get("chrome://canvasfox/content/version.txt")).text()).trim();
  const result = { current, ...(await installUpdate(current, Services.dirsvc.get("GreD", Ci.nsIFile).path, source)) };
  ready = result.version && !result.blocked ? result : null;
  return result;
}

export async function checkUpdate(source) {
  if (ready) {
    return ready;
  }
  looking ??= look(source).finally(() => (looking = null));
  return looking;
}

export const updateText = ({ current, version, blocked }) =>
  !version
    ? `Canvasfox ${current} is up to date.`
    : blocked
      ? `Canvasfox ${version} is out. Run the installer again to get it.`
      : `Canvasfox ${version} is ready. Restart to use it.`;

export async function update(win) {
  if (checked) {
    return;
  }
  checked = true;
  const result = await checkUpdate();
  if (result.version) {
    const button = { label: "Restart now", accessKey: "R", callback: restart };
    win.gNotificationBox?.appendNotification("canvasfox-update", { label: updateText(result), priority: win.gNotificationBox.PRIORITY_INFO_MEDIUM }, result.blocked ? [] : [button]);
  }
}
