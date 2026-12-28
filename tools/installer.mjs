import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { ico } from "./icon.mjs";

const TAR = join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe");
const MAKENSIS = process.env.MAKENSIS ?? join(homedir(), ".mozbuild", "nsis", "bin", "makensis.exe");
const SHIPPED = f => !f.startsWith("test/") && (/\.(mjs|css|svg)$/.test(f) || f === "canvasea.js");

export function installer(root, sources) {
  const out = join(root, "release");
  const stage = join(out, "stage");
  const files = join(stage, "files");
  const { version } = JSON.parse(readFileSync(join(root, "release.json"), "utf8"));
  const put = (from, to) => {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  };
  rmSync(out, { recursive: true, force: true });

  for (const file of sources.filter(SHIPPED)) {
    put(join(root, "src", file), join(files, "canvasea", file));
  }
  appendFileSync(join(files, "canvasea", "canvasea.js"), `pref("canvasea.version", "${version}");\n`);
  writeFileSync(join(files, "canvasea", "chrome.manifest"), "content canvasea ./\n");
  put(join(root, "loader", "canvasea.cfg"), join(files, "canvasea.cfg"));
  put(join(root, "loader", "autoconfig.js"), join(files, "defaults", "pref", "canvasea-autoconfig.js"));
  put(join(root, "tools", "install.ps1"), join(stage, "install.ps1"));

  const icon = ico();
  const icons = join(files, "browser", "chrome", "icons", "default");
  mkdirSync(icons, { recursive: true });
  writeFileSync(join(icons, "main-window.ico"), icon);
  writeFileSync(join(stage, "Canvasea.ico"), icon);

  execFileSync(TAR, ["-a", "-cf", join(out, "canvasea-files.zip"), "-C", files, "canvasea", "canvasea.cfg"]);
  const setup = join(out, `CanvaseaSetup-${version}.exe`);
  const flags = [`-DSTAGE=${stage}`, `-DOUT=${setup}`, `-DVERSION=${version}`, "-V2"];
  execFileSync(MAKENSIS, [...flags, join(root, "tools", "installer.nsi")], { stdio: "inherit" });
  rmSync(stage, { recursive: true, force: true });
  const digest = name => createHash("sha256").update(readFileSync(join(out, name))).digest("hex");
  const assets = [`CanvaseaSetup-${version}.exe`, "canvasea-files.zip"];
  writeFileSync(join(out, "SHA256SUMS.txt"), assets.map(name => `${digest(name)}  ${name}\n`).join(""));
  console.log(`release/CanvaseaSetup-${version}.exe\nrelease/canvasea-files.zip\nrelease/SHA256SUMS.txt`);
}
