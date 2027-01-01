import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { signedFiles } from "../../src/core/release.mjs";
import { createKey, embed, openKey, signRelease } from "../../tools/sign.mjs";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const passphrase = "correct horse battery";

test("only releases signed with the key are accepted", { timeout: 120000 }, async () => {
  const work = mkdtempSync(join(tmpdir(), "canvasfox-release-"));
  const root = join(work, "repo");
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.autocrlf=false", ...args], { cwd: root, stdio: "pipe" });
  const put = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  try {
    for (const path of ["src/core/release.mjs", "installer/unix.sh", "installer/windows.ps1", "installer/setup/Setup.cs"]) {
      cpSync(join(repo, path), join(root, path), { recursive: true });
    }
    put("src/version.txt", "2.0.0\n");
    put("loader/canvasfox.cfg", "cfg\n");
    put("loader/autoconfig.js", "boot\n");
    put("installer/canvasfox.ico", "ico");
    const file = join(work, "key.json");
    embed(root, createKey(passphrase, file));
    assert.throws(() => openKey("wrong passphrase", file), /Wrong passphrase/);
    git("init", "-q");
    git("add", "-A");
    assert.equal(signRelease(root, openKey(passphrase, file)), "2.0.0");
    const read = path => readFileSync(join(root, path), "utf8");
    const key = read("src/core/release.mjs").match(/KEY = "([^"]+)"/)[1];
    const manifest = Buffer.from(read("release.txt"));
    const signed = await signedFiles(key, manifest, read("release.sig"));
    assert.equal(signed.version, "2.0.0");
    assert.ok(signed.files.has("loader/canvasfox.cfg"));
    assert.equal(await signedFiles(key, Buffer.concat([manifest, Buffer.from("x")]), read("release.sig")), null);

    put("src/core/release.mjs", read("src/core/release.mjs").replace(/KEY = "[^"]+"/, 'KEY = ""'));
    git("add", "-A");
    assert.equal(signRelease(root, openKey(passphrase, file)), "2.0.0");

    if (process.platform !== "win32") {
      return;
    }
    const install = () => {
      git("add", "-A");
      const zip = join(work, "release.zip");
      git("archive", "--format=zip", "--prefix=repo-main/", "-o", zip, git("write-tree").toString().trim());
      const firefox = join(work, "firefox");
      mkdirSync(join(firefox, "browser"), { recursive: true });
      writeFileSync(join(firefox, "omni.ja"), "");
      const env = { ...process.env, LOCALAPPDATA: work, CANVASFOX_ARCHIVE: zip, CANVASFOX_SOURCE: "", CANVASFOX_NO_SHORTCUTS: "1" };
      return execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(root, "installer", "windows.ps1"), "-Mode", "existing", "-FirefoxDir", firefox], { env, stdio: "pipe" }).toString();
    };
    assert.match(install(), /Done/);
    put("src/extra.mjs", "evil\n");
    assert.throws(install, error => /not signed/.test(error.stdout));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
