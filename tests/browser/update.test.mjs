import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { launch, prepare } from "../../tools/browser.mjs";

describe("self update", () => {
  let browser;
  before(async () => {
    browser = await launch(prepare(), { prefs: { "canvasfox.updates": false, canvasfox_hint: 9 } });
  }, { timeout: 180000 });
  after(() => browser?.close());

  it("stages a newer version from an archive and applies it on restart", { timeout: 180000 }, async () => {
    const r = await browser.run(async () => {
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
      const add = (name, path) => writer.addEntryFile(`repo-main/${name}`, 6, file(path), false);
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
      writer.close();
      const version = PathUtils.join(dir, "version.txt");
      await IOUtils.writeUTF8(version, "9.0.0\n");
      const source = { version: PathUtils.toFileURI(version), archive: PathUtils.toFileURI(zip) };
      const same = await installUpdate("9.0.0", app, source);
      const result = await installUpdate("0.3.0", app, source);
      return { same, result, staged: await IOUtils.exists(PathUtils.join(app, "canvasfox.new", "marker.txt")) };
    });
    assert.deepEqual(r, { same: null, result: { version: "9.0.0" }, staged: true });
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
  });
});
