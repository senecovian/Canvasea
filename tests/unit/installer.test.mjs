import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../installer/windows.ps1", import.meta.url));

function check(installed, newest) {
  const data = mkdtempSync(join(tmpdir(), "canvasfox-check-"));
  const write = (text, ...names) => {
    mkdirSync(join(data, ...names, ".."), { recursive: true });
    writeFileSync(join(data, ...names), text);
  };
  write("", "Canvasfox", "firefox", "omni.ja");
  write(`${installed}\n`, "Canvasfox", "firefox", "canvasfox", "version.txt");
  write(`${newest}\n`, "source", "src", "version.txt");
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, "-Ui", "-Mode", "check"], { env: { ...process.env, LOCALAPPDATA: data, CANVASFOX_SOURCE: join(data, "source"), CANVASFOX_NO_SHORTCUTS: "1" }, encoding: "utf8" });
    return ["newest", "copy"].map(key => out.match(new RegExp(`@${key}\\|([^|\\r\\n]+)`))?.[1]);
  } finally {
    rmSync(data, { recursive: true, force: true });
  }
}

test("setup does not offer an older stable version as an update", { skip: process.platform !== "win32" }, () => {
  assert.deepEqual(check("1.4.12.1", "1.4.12"), ["1.4.12.1", "1.4.12.1"]);
  assert.deepEqual(check("1.4.11.3", "1.4.12"), ["1.4.12", "1.4.11.3"]);
  assert.deepEqual(check("1.4.12", "1.4.12"), ["1.4.12", "1.4.12"]);
});
