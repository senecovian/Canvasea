import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { jar, root, sources, src, walk } from "./cv.mjs";

const LIMIT = 220;
const failures = [];
const read = (...parts) => readFileSync(join(...parts), "utf8").replaceAll("\r\n", "\n");
const files = sources();
const arch = read(root, "ARCH.md");

if (read(src, "jar.mn") !== jar()) {
  failures.push("src/jar.mn stale: node tools/cv.mjs sync");
}

for (const file of files) {
  const text = read(src, file);
  const lines = text.split("\n").length;
  if (/\.(mjs|css)$/.test(file) && lines > LIMIT) {
    failures.push(`src/${file}: ${lines} lines > ${LIMIT}, split it`);
  }
  if (!file.startsWith("test/") && file !== "jar.mn" && !arch.includes(`\`${file}\``)) {
    failures.push(`ARCH.md: missing \`${file}\``);
  }
  if (file.endsWith(".mjs")) {
    try {
      execFileSync(process.execPath, ["--check", join(src, file)], { stdio: "pipe" });
    } catch (e) {
      failures.push(`src/${file}: ${e.stderr.toString().trim()}`);
    }
    if (file.startsWith("core/") && /\b(ChromeUtils|Services|document|gBrowser)\b/.test(text)) {
      failures.push(`src/${file}: core/ must stay browser-free`);
    }
    for (const [, target] of text.matchAll(/from "(\.[^"]+)"/g)) {
      const resolved = new URL(target, `file:///${file}`).pathname.slice(1);
      if (!files.includes(resolved)) {
        failures.push(`src/${file}: unresolved import ${target}`);
      }
    }
  }
}

for (const [, named] of arch.matchAll(/`([\w/.-]+\.(?:mjs|css|svg|manifest|build|js))`/g)) {
  if (!files.includes(named) && ![...walk(join(root, "tools")), ...walk(join(root, "loader"))].some(f => f.replaceAll("\\", "/").endsWith(named))) {
    failures.push(`ARCH.md: \`${named}\` does not exist`);
  }
}

try {
  new Function(read(root, "loader", "canvasea.cfg"));
} catch (e) {
  failures.push(`loader/canvasea.cfg: ${e.message}`);
}

try {
  const tests = walk(join(root, "tests", "unit")).filter(f => f.endsWith(".test.mjs"));
  execFileSync(process.execPath, ["--test", ...tests], { stdio: "pipe" });
} catch (e) {
  failures.push(e.stdout.toString().split("\n").slice(-60).join("\n"));
}

console.log(failures.length ? failures.join("\n") : "check ok");
process.exit(failures.length ? 1 : 0);
