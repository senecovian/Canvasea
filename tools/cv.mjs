import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const src = join(root, "src");
const engine = join(root, "engine");
const config = JSON.parse(readFileSync(join(root, "engine.json"), "utf8"));
const mozbuild = process.env.MOZILLABUILD ?? "C:\\mozilla-build";
const windows = process.platform === "win32";

const MOZCONFIG = `ac_add_options --enable-application=browser
ac_add_options --enable-artifact-builds
mk_add_options MOZ_OBJDIR=@TOPSRCDIR@/obj-canvasea
`;

export const walk = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

export const sources = () => walk(src).map(f => relative(src, f).replaceAll("\\", "/")).sort();

const PACKAGED = f => !f.startsWith("test/") && /\.(mjs|css|svg)$/.test(f);

export const jar = () =>
  "browser.jar:\n" +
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

const refresh = () => {
  sync();
  mach("build", "faster");
};

function sync() {
  writeFileSync(join(src, "jar.mn"), jar());
  const link = join(engine, "browser", "components", "canvasea");
  if (!existsSync(link)) {
    symlinkSync(src, link, "junction");
  }
  const exclude = join(engine, ".git", "info", "exclude");
  if (!readFileSync(exclude, "utf8").includes("/browser/components/canvasea")) {
    appendFileSync(exclude, "\n/browser/components/canvasea\n/mozconfig\n/obj-canvasea/\n");
  }
  for (const name of readdirSync(join(root, "patches")).sort()) {
    const patch = join(root, "patches", name);
    try {
      git("apply", "--reverse", "--check", patch);
    } catch {
      git("apply", patch);
    }
  }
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
    mach("build", ...args);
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
  shot() {
    refresh();
    const dir = join(root, "shots");
    mkdirSync(dir, { recursive: true });
    process.env.CANVASEA_SHOTS = dir;
    mach("test", "browser/components/canvasea/test/browser/browser_shot.js", "--headless");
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
