import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TAR = join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe");
const LAUNCHER = '@echo off\r\nstart "" "%~dp0app\\firefox.exe" -profile "%LOCALAPPDATA%\\Canvasea\\Profile" %*\r\n';

export function release(root) {
  const dist = join(root, "engine", "obj-canvasea", "dist");
  const out = join(root, "release");
  const top = join(out, "Canvasea");
  const { version } = JSON.parse(readFileSync(join(root, "release.json"), "utf8"));
  const zip = readdirSync(dist).find(f => f.endsWith(".win64.zip"));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(top, { recursive: true });
  execFileSync(TAR, ["-xf", join(dist, zip), "-C", top]);
  renameSync(join(top, "firefox"), join(top, "app"));
  writeFileSync(join(top, "Canvasea.cmd"), LAUNCHER);
  const name = `Canvasea-${version}-win64.zip`;
  execFileSync(TAR, ["-a", "-cf", join(out, name), "-C", out, "Canvasea"]);
  rmSync(top, { recursive: true, force: true });
  console.log(`release/${name}`);
}
