import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => readFileSync(new URL(`../../installer/${name}`, import.meta.url));

test("CanvasfoxSetup.exe is built from the current sources", () => {
  const exe = read("CanvasfoxSetup.exe");
  for (const name of ["setup/Setup.cs", "setup/window.xaml", "canvasfox.ico"]) {
    assert.ok(exe.includes(read(name)), `${name} changed: run node tools/setup.mjs`);
  }
});
