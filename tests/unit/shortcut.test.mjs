import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { tieShortcuts } from "../../src/bridge/shortcut.mjs";

const file = (path, disk) => ({
  path,
  clone: () => file(path, disk),
  append(name) {
    this.path += `/${name}`;
  },
  exists() {
    return this.path in disk;
  },
  get lastModifiedTime() {
    return disk[this.path];
  },
});

function windows(disk) {
  const made = [];
  const prefs = {};
  const shell = {
    async createShortcut(exe, args, title, icon, index, id, folder, name) {
      made.push([folder, args[1], icon.path, id]);
      disk[`${folder}/${name}`] = made.length + 100;
    },
  };
  const service = value => ({ getService: () => value });
  globalThis.Ci = { nsIWindowsShellService: {} };
  globalThis.Cc = { "@mozilla.org/browser/shell-service;1": service(shell), "@mozilla.org/windows-taskbar;1": service({ defaultGroupId: "ID" }) };
  globalThis.Services = {
    dirsvc: { get: key => file({ Progs: "Programs", Desk: "Desktop" }[key] ?? key, disk) },
    prefs: { getStringPref: (key, fallback) => prefs[key] ?? fallback, setStringPref: (key, value) => (prefs[key] = value) },
  };
  return { made, home: file("home", disk) };
}

afterEach(() => ["Ci", "Cc", "Services"].forEach(name => delete globalThis[name]));

test("shortcuts get the taskbar id once, and again after setup rewrites them", async () => {
  const disk = { "home/Canvasfox.ico": 1, "home/Profile": 1, "Programs/Canvasfox.lnk": 1, "Desktop/Canvasfox.lnk": 1 };
  const { made, home } = windows(disk);
  assert.deepEqual(await tieShortcuts(home), ["Programs", "Desktop"]);
  assert.deepEqual(made[0], ["Programs", "home/Profile", "home/Canvasfox.ico", "ID"]);
  assert.deepEqual(await tieShortcuts(home), []);
  disk["Programs/Canvasfox.lnk"] = 500;
  assert.deepEqual(await tieShortcuts(home), ["Programs", "Desktop"]);
});

test("a shortcut the user removed stays removed", async () => {
  const { made, home } = windows({ "home/Canvasfox.ico": 1, "home/Profile": 1 });
  assert.deepEqual(await tieShortcuts(home), []);
  assert.equal(made.length, 0);
});
