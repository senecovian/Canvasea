import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prepare } from "./browser.mjs";

const PARTS = 3;
const file = fileURLToPath(new URL("../tests/browser/canvas.test.mjs", import.meta.url));
const names = [...readFileSync(file, "utf8").matchAll(/^  it\("([^"]+)"/gm)].map(m => m[1]);
const escape = text => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const env = { ...process.env, CANVASFOX_READY: prepare() };

const run = part =>
  new Promise(resolve => {
    const pattern = `(${names.filter((_, i) => i % PARTS === part).map(escape).join("|")})$`;
    const child = spawn(process.execPath, ["--test", "--test-timeout=90000", `--test-name-pattern=${pattern}`, file], { env });
    let out = "";
    child.stdout.on("data", data => (out += data));
    child.on("exit", () => {
      const failed = out.indexOf("failing tests");
      if (failed >= 0) {
        console.log(out.slice(failed));
      }
      resolve((out.match(/^  ✔/gm) ?? []).length);
    });
  });

const passed = (await Promise.all(Array.from({ length: PARTS }, (_, i) => run(i)))).reduce((a, b) => a + b, 0);
console.log(`${passed}/${names.length} passed`);
process.exitCode = passed === names.length ? 0 : 1;
