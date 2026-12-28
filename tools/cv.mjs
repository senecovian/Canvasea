import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { brand } from "./brand.mjs";
import { installer } from "./installer.mjs";

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const src = join(root, "src");
const engine = join(root, "engine");
const config = JSON.parse(readFileSync(join(root, "engine.json"), "utf8"));
const mozbuild = process.env.MOZILLABUILD ?? "C:\\mozilla-build";
const windows = process.platform === "win32";

const MOZCONFIG = `ac_add_options --enable-application=browser
ac_add_options --enable-artifact-builds
ac_add_options --with-branding=browser/branding/canvasea
mk_add_options MOZ_OBJDIR=@TOPSRCDIR@/obj-canvasea
`;

const EXCLUDED = ["/browser/components/canvasea", "/browser/branding/canvasea/", "/mozconfig", "/obj-canvasea/"];

export const walk = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

export const sources = () => walk(src).map(f => relative(src, f).replaceAll("\\", "/")).sort();

const PACKAGED = f => !f.startsWith("test/") && /\.(mjs|css|svg)$/.test(f);

export const jar = () =>
  "browser.jar:\n% content canvasea %content/browser/canvasea/\n" +
  sources()
    .filter(PACKAGED)
    .map(f => `   content/browser/canvasea/${f}  (${f})\n`)
    .join("");

const git = (...args) => execFileSync("git", ["-C", engine, ...args], { encoding: "utf8", stdio: "pipe" });

function mach(...args) {
  const env = { ...process.env, MOZCONFIG: join(engine, "mozconfig"), DISABLE_TELEMETRY: "1" };
  if (windows) {
    env.MOZILLABUILD = mozbuild;
    const extra = [join(mozbuild, "msys2", "usr", "bin"), join(mozbuild, "bin")].join(";");
    const key = Object.keys(env).find(k => k.toUpperCase() === "PATH");
    env[key] = `${env[key]};${extra}`;
  }
  const python = windows ? join(mozbuild, "python3", "python.exe") : "python3";
  const result = spawnSync(python, ["mach", ...args], { cwd: engine, env, stdio: "inherit" });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function fetch() {
  if (existsSync(engine)) {
    return;
  }
  const options = ["-c", "core.autocrlf=false", "-c", "core.longpaths=true", "-c", "core.eol=lf"];
  const clone = ["clone", "--depth", "30", "--single-branch", "--branch", config.tag, config.repo, engine];
  execFileSync("git", [...options, ...clone], { stdio: "inherit" });
}

const stamp = join(engine, "obj-canvasea", "canvasea-mozconfig");

function full(args = []) {
  mach("build", ...args);
  if (!args.length) {
    writeFileSync(stamp, MOZCONFIG);
  }
}

function refresh() {
  sync();
  const current = existsSync(stamp) && readFileSync(stamp, "utf8") === MOZCONFIG;
  return current ? mach("build", "faster") : full();
}

function sync() {
  writeFileSync(join(src, "jar.mn"), jar());
  const link = join(engine, "browser", "components", "canvasea");
  if (!existsSync(link)) {
    symlinkSync(src, link, "junction");
  }
  const exclude = join(engine, ".git", "info", "exclude");
  const listed = readFileSync(exclude, "utf8").split(/\r?\n/);
  const missing = EXCLUDED.filter(line => !listed.includes(line));
  if (missing.length) {
    appendFileSync(exclude, `\n${missing.join("\n")}\n`);
  }
  for (const name of readdirSync(join(root, "patches")).sort()) {
    const patch = join(root, "patches", name);
    try {
      git("apply", "--reverse", "--check", patch);
    } catch {
      git("apply", patch);
    }
  }
  brand(engine, join(root, "branding"), walk);
  writeFileSync(join(engine, "mozconfig"), MOZCONFIG);
}

const commands = {
  setup() {
    fetch();
    sync();
    mach("--no-interactive", "bootstrap", "--application-choice", "browser_artifact_mode", "--no-system-changes");
  },
  sync,
  build(args) {
    sync();
    full(args);
  },
  run(args) {
    refresh();
    mach("run", ...args);
  },
  test(args) {
    refresh();
    mach("test", "browser/components/canvasea/test/browser", "--headless", ...args);
    mach("marionette-test", "browser/components/canvasea/test/marionette/test_restart.py", "--headless");
  },
  smoke() {
    refresh();
    const script = join(root, "tools", "smoke.ps1");
    execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script], { stdio: "inherit" });
  },
  shots() {
    refresh();
    mach("marionette-test", join(root, "tools", "shots", "test_shots.py"), "--headless");
  },
  release() {
    installer(root, sources());
  },
  mach: args => mach(...args),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [name, ...args] = process.argv.slice(2);
  if (!Object.hasOwn(commands, name)) {
    console.log(`usage: node tools/cv.mjs ${Object.keys(commands).join("|")}`);
    process.exit(1);
  }
  commands[name](args);
}
