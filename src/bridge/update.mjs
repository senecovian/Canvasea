import { channelSource, wanted } from "../core/version.mjs";
import { digest, KEY, signedFiles } from "../core/release.mjs";
import { loadSettings } from "./settings.mjs";

const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
let looking = null;
let ready = null;
const UNSIGNED = "Canvasfox update: bad signature";
const SEEN = "canvasfox_version";

const get = async url => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 0) {
    throw new Error(`Canvasfox update: ${response.status} ${url}`);
  }
  return response;
};

const text = async url => (await (await get(url)).text()).trim();
export const installedVersion = () => text("chrome://canvasfox/content/version.txt");
export const readNotes = source => text((source ?? channelSource(loadSettings().channel)).notes);
export const seenVersion = () => Services.prefs.getStringPref(SEEN, "");
export const markSeen = version => Services.prefs.setStringPref(SEEN, version);
export const offline = () => Services.prefs.getBoolPref("canvasfox.offline", false);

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

const LOADER = { "canvasfox.cfg": ["canvasfox.cfg"], "autoconfig.js": ["defaults", "pref", "canvasfox-autoconfig.js"] };

async function placeLoader(app, staging) {
  const folder = PathUtils.join(staging, "loader");
  for (const [name, path] of Object.entries(LOADER)) {
    const target = PathUtils.join(app, ...path);
    await IOUtils.makeDirectory(PathUtils.parent(target));
    await unlock(target);
    await IOUtils.move(PathUtils.join(folder, name), target);
  }
  await discard(folder);
}

async function readSigned(files, write, staging, key, version) {
  const parts = [];
  for (const name of ["release.txt", "release.sig"]) {
    const entry = files.find(([, path]) => path === name)?.[0];
    if (!entry) {
      throw new Error(UNSIGNED);
    }
    const target = PathUtils.join(staging, name);
    await write(entry, target);
    parts.push(await IOUtils.read(target));
    await IOUtils.remove(target);
  }
  const signed = await signedFiles(key, parts[0], new TextDecoder().decode(parts[1]));
  if (signed?.version !== version) {
    throw new Error(UNSIGNED);
  }
  return signed.files;
}

async function extract(zip, staging, key, version) {
  const reader = Cc["@mozilla.org/libjar/zip-reader;1"].createInstance(Ci.nsIZipReader);
  reader.open(new FileUtils.File(zip));
  try {
    const files = [...reader.findEntries("*")].filter(e => !e.endsWith("/")).map(e => [e, e.slice(e.indexOf("/") + 1)]);
    const code = files.filter(([, path]) => path.startsWith("src/"));
    const boot = files.filter(([, path]) => path.startsWith("loader/") && LOADER[path.slice(7)]);
    if (!code.length || boot.length !== 2) {
      throw new Error("Canvasfox update: unexpected archive");
    }
    const write = async (entry, target) => {
      await IOUtils.makeDirectory(PathUtils.parent(target));
      await unlock(target);
      reader.extract(entry, new FileUtils.File(target));
      await IOUtils.setPermissions(target, 0o644, false);
    };
    const signed = key ? await readSigned(files, write, staging, key, version) : null;
    const all = [...code, ...boot];
    const listed = [...(signed?.keys() ?? [])].filter(path => path.startsWith("src/") || (path.startsWith("loader/") && LOADER[path.slice(7)]));
    if (signed && (listed.length !== all.length || !all.every(([, path]) => signed.has(path)))) {
      throw new Error(UNSIGNED);
    }
    for (const [entry, path] of all) {
      const target = PathUtils.join(staging, ...path.split("/").slice(path.startsWith("src/") ? 1 : 0));
      await write(entry, target);
      if (signed && (await digest(await IOUtils.read(target))) !== signed.get(path)) {
        throw new Error(UNSIGNED);
      }
    }
    await IOUtils.writeUTF8(PathUtils.join(staging, "chrome.manifest"), "content canvasfox ./\n");
  } finally {
    reader.close();
  }
}

export async function installUpdate(current, app, source = channelSource("stable"), { back, reinstall, stable } = {}) {
  const version = (await (await get(source.version)).text()).trim();
  if (!reinstall && !wanted(version, current, back)) {
    return null;
  }
  if (stable && version.split(".").length > 3) {
    return { version, rejected: true };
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
    await extract(zip, staging, source.key ?? KEY, version);
  } catch (error) {
    if (error.message !== UNSIGNED) {
      throw error;
    }
    await discard(staging);
    return { version, rejected: true };
  } finally {
    await IOUtils.remove(zip);
  }
  await discard(ready);
  await placeLoader(app, staging);
  await IOUtils.move(staging, ready);
  await IOUtils.writeUTF8(PathUtils.join(app, "browser", ".purgecaches"), "");
  Services.appinfo.invalidateCachesOnRestart();
  return { version };
}

export const restart = () => Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart);

async function look(channel, source, manual) {
  const current = await installedVersion();
  const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
  const reinstall = !!ready;
  if (reinstall) {
    ready = null;
    await discard(PathUtils.join(app, "canvasfox.new"));
  }
  const options = { back: manual && channel === "stable", reinstall, stable: channel === "stable" };
  const result = { current, channel, ...(await installUpdate(current, app, source, options)) };
  ready = result.version && !result.blocked && !result.rejected ? result : null;
  return result;
}

export async function checkUpdate(source, manual) {
  const { channel } = loadSettings();
  while (looking && looking.channel !== channel) {
    await looking.done.catch(() => {});
  }
  if (ready?.channel === channel) {
    return ready;
  }
  looking ??= { channel, done: look(channel, source ?? channelSource(channel), manual).finally(() => (looking = null)) };
  return looking.done;
}

export async function peekUpdate(source, manual) {
  if (ready) {
    return { ...(await checkUpdate(source, manual)), ready: true };
  }
  const { channel } = loadSettings();
  const current = await installedVersion();
  const version = await text((source ?? channelSource(channel)).version);
  return { current, channel, version: wanted(version, current, manual && channel === "stable") ? version : null };
}
