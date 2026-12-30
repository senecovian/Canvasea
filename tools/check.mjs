import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const LIMIT = 220;
const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "src");
const failures = [];
const walk = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const list = dir => walk(join(root, dir)).map(f => relative(join(root, dir), f).replaceAll("\\", "/"));
const read = (...parts) => readFileSync(join(...parts), "utf8").replaceAll("\r\n", "\n");
const files = list("src");
const arch = read(root, "ARCH.md");

for (const file of files) {
  const text = read(src, file);
  const lines = text.split("\n").length;
  if (/\.(mjs|css)$/.test(file) && lines > LIMIT) {
    failures.push(`src/${file}: ${lines} lines > ${LIMIT}, split it`);
  }
  if (!arch.includes(`\`${file}\``)) {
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
      if (!files.includes(new URL(target, `file:///${file}`).pathname.slice(1))) {
        failures.push(`src/${file}: unresolved import ${target}`);
      }
    }
  }
}

const known = [...files, ...list("tools"), ...list("loader")];
for (const [, named] of arch.matchAll(/`([\w/.-]+\.(?:mjs|css|svg|js|cfg))`/g)) {
  if (!known.some(f => f === named || named.endsWith(`/${f}`))) {
    failures.push(`ARCH.md: \`${named}\` does not exist`);
  }
}

try {
  new Function(read(root, "loader", "canvasfox.cfg"));
} catch (e) {
  failures.push(`loader/canvasfox.cfg: ${e.message}`);
}

try {
  const tests = walk(join(root, "tests", "unit")).filter(f => f.endsWith(".test.mjs"));
  execFileSync(process.execPath, ["--test", ...tests], { stdio: "pipe" });
} catch (e) {
  failures.push(e.stdout.toString().split("\n").slice(-60).join("\n"));
}

console.log(failures.length ? failures.join("\n") : "check ok");
process.exit(failures.length ? 1 : 0);
