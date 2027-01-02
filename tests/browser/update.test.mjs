import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { launch, prepare } from "../../tools/browser.mjs";

describe("self update", () => {
  let browser;
  before(async () => {
    browser = await launch(prepare(), { prefs: { canvasfox_hint: 9 } });
  }, { timeout: 180000 });
  after(() => browser?.close());

  it("stages a newer version from an archive and applies it on restart", { timeout: 180000 }, async () => {
    const { key, ...r } = await browser.run(async () => {
      const { installUpdate } = ChromeUtils.importESModule("chrome://canvasfox/content/bridge/update.mjs");
      const dir = PathUtils.join(PathUtils.profileDir, "fake-release");
      const zip = PathUtils.join(dir, "release.zip");
      await IOUtils.makeDirectory(dir);
      const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
      const writer = Cc["@mozilla.org/zipwriter;1"].createInstance(Ci.nsIZipWriter);
      const file = path => {
        const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
        f.initWithPath(path);
        return f;
      };
      writer.open(file(zip), 0x02 | 0x08 | 0x20);
      const listed = [];
      const add = (name, path) => {
        listed.push([name, path]);
        writer.addEntryFile(`repo-main/${name}`, 6, file(path), false);
      };
      const marker = PathUtils.join(dir, "marker.txt");
      await IOUtils.writeUTF8(marker, "new");
      const walk = async (folder, prefix) => {
        for (const child of await IOUtils.getChildren(folder)) {
          const name = `${prefix}/${PathUtils.filename(child)}`;
          if ((await IOUtils.stat(child)).type === "directory") {
            await walk(child, name);
          } else if (!child.endsWith("chrome.manifest")) {
            add(name, child);
          }
        }
      };
      await walk(PathUtils.join(app, "canvasfox"), "src");
      add("src/marker.txt", marker);
      add("loader/canvasfox.cfg", PathUtils.join(app, "canvasfox.cfg"));
      add("loader/autoconfig.js", PathUtils.join(app, "defaults", "pref", "canvasfox-autoconfig.js"));
      const algorithm = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
      const pair = await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"]);
      const base64 = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)));
      const lines = await Promise.all(listed.map(async ([name, path]) => `${await IOUtils.computeHexDigest(path, "sha256")}  ${name}`));
      const manifest = `version 9.0.0\n${lines.join("\n")}\n`;
      for (const [name, text] of [["release.txt", manifest], ["release.sig", base64(await crypto.subtle.sign(algorithm, pair.privateKey, new TextEncoder().encode(manifest)))]]) {
        const path = PathUtils.join(dir, name);
        await IOUtils.writeUTF8(path, text);
        add(name, path);
      }
      writer.close();
      const key = base64(await crypto.subtle.exportKey("spki", pair.publicKey));
      const bytes = await IOUtils.read(zip);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < bytes.length - 46; i++) {
        if (view.getUint32(i, true) === 0x02014b50) {
          view.setUint8(i + 5, 0);
          view.setUint32(i + 38, 0, true);
        }
      }
      await IOUtils.write(zip, bytes);
      const version = PathUtils.join(dir, "version.txt");
      await IOUtils.writeUTF8(version, "9.0.0\n");
      const notes = PathUtils.join(dir, "CHANGELOG.md");
      await IOUtils.writeUTF8(notes, "# Changelog\n\n## 9.0.0\n\n- **New** thing\n\n## 1.0.0\n\n- Old thing\n");
      const source = { version: PathUtils.toFileURI(version), archive: PathUtils.toFileURI(zip), notes: PathUtils.toFileURI(notes), key };
      const same = await installUpdate("9.0.0", app, source);
      const { Canvasfox } = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs");
      while (!Canvasfox.get(window)) {
        await new Promise(r => setTimeout(r, 50));
      }
      const { commands, stage } = Canvasfox.get(window);
      const said = async from => {
        await commands.checkUpdates(from);
        return [...stage.toast.el.children].filter(e => !e.hidden).map(e => e.textContent);
      };
      const failed = await said({ ...source, version: `${source.version}.missing` });
      const old = PathUtils.join(dir, "old.txt");
      await IOUtils.writeUTF8(old, "0.0.1.1\n");
      const current = await said({ ...source, version: PathUtils.toFileURI(old) });
      await commands.checkUpdates(source);
      const panel = stage.news.el;
      const offered = [stage.popup, panel.querySelector("h2").textContent, ...[...panel.querySelectorAll("li")].map(e => e.textContent)];
      panel.querySelector('[data-answer="yes"]').click();
      while (!stage.toast.el.textContent.includes("ready")) {
        await new Promise(r => setTimeout(r, 50));
      }
      const found = [...stage.toast.el.children].filter(e => !e.hidden).map(e => e.textContent);
      const read = Services.prefs.getStringPref("canvasfox_version");
      Services.prefs.setStringPref("canvasfox_version", "0.9.0");
      await Canvasfox.get(window).news.whatsNew({ notes: source.notes });
      const news = [stage.popup, panel.querySelector("h2").textContent.startsWith("What's new"), panel.querySelectorAll("li").length];
      panel.querySelector('[data-answer="yes"]').click();
      Services.prefs.setBoolPref("canvasfox.showNews", false);
      Services.prefs.setStringPref("canvasfox_version", "0.9.0");
      await Canvasfox.get(window).news.whatsNew({ notes: source.notes });
      const quiet = [stage.popup === "news", Services.prefs.getStringPref("canvasfox_version") !== "0.9.0"];
      Services.prefs.clearUserPref("canvasfox.showNews");
      const kept = await installUpdate("9.0.0.1", app, source);
      const back = await installUpdate("9.0.0.1", app, source, { back: true });
      const other = PathUtils.join(dir, "other.txt");
      await IOUtils.writeUTF8(other, "9.0.1\n");
      const forged = await installUpdate("9.0.0", app, { ...source, version: PathUtils.toFileURI(other) });
      const result = await installUpdate("0.3.0", app, source);
      return { key, offered, read, news, quiet, forged, same, kept, back, result, failed, found, current: /^Canvasfox [\d.]+ is up to date\.$/.test(current[0]) && current.length === 1, staged: await IOUtils.exists(PathUtils.join(app, "canvasfox.new", "marker.txt")) };
    });
    assert.deepEqual(r, {
      same: null,
      kept: null,
      offered: ["news", "Canvasfox 9.0.0 is available", "New thing"],
      read: "9.0.0",
      news: ["news", true, 1],
      quiet: [false, true],
      forged: { version: "9.0.1", rejected: true },
      back: { version: "9.0.0" },
      result: { version: "9.0.0" },
      failed: ["Could not check for updates. Check your connection.", "Try again"],
      found: ["Canvasfox 9.0.0 is ready. Restart to use it.", "Restart now"],
      current: true,
      staged: true });
    await browser.restart();
    const after = await browser.run(async () => {
      const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
      const { Canvasfox } = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs");
      for (let i = 0; i < 100 && !Canvasfox.get(window); i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      return {
        applied: await IOUtils.exists(PathUtils.join(app, "canvasfox", "marker.txt")),
        left: await IOUtils.exists(PathUtils.join(app, "canvasfox.new")),
        running: !!Canvasfox.get(window),
      };
    });
    assert.deepEqual(after, { applied: true, left: false, running: true });
    const again = await browser.run(async key => {
      const { installUpdate } = ChromeUtils.importESModule("chrome://canvasfox/content/bridge/update.mjs", { global: "current" });
      const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
      const dir = PathUtils.join(PathUtils.profileDir, "fake-release");
      const source = { version: PathUtils.toFileURI(PathUtils.join(dir, "version.txt")), archive: PathUtils.toFileURI(PathUtils.join(dir, "release.zip")), key };
      const leftover = PathUtils.join(app, "canvasfox.download", "old.mjs");
      await IOUtils.writeUTF8(leftover, "old");
      await IOUtils.setPermissions(leftover, 0o444, false);
      await IOUtils.remove(PathUtils.join(app, "canvasfox", "marker.txt"));
      return installUpdate("0.3.0", app, source);
    }, key);
    assert.deepEqual(again, { version: "9.0.0" });
    await browser.restart();
    const last = await browser.run(async () => {
      const app = Services.dirsvc.get("GreD", Ci.nsIFile).path;
      const has = (...path) => IOUtils.exists(PathUtils.join(app, ...path));
      return [await has("canvasfox", "marker.txt"), await has("canvasfox", "old.mjs"), await has("canvasfox", "loader"), await has("canvasfox.cfg"), await has("defaults", "pref", "canvasfox-autoconfig.js")];
    });
    assert.deepEqual(last, [true, false, false, true, true]);
  });
});
