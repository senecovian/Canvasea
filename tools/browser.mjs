import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { connect } from "./marionette.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const windows = process.platform === "win32";
const mac = process.platform === "darwin";

const CANDIDATES = windows
  ? [join(process.env.ProgramFiles ?? "C:\\Program Files", "Mozilla Firefox")]
  : mac
    ? ["/Applications/Firefox.app"]
    : ["/usr/lib/firefox", "/usr/lib64/firefox", "/opt/firefox"];

const resources = dir => (mac ? join(dir, "Contents", "Resources") : dir);
const version = dir => readFileSync(join(resources(dir), "application.ini"), "utf8");

export function prepare() {
  if (process.env.CANVASFOX_READY) {
    return process.env.CANVASFOX_READY;
  }
  const source = process.env.CANVASFOX_FIREFOX ?? CANDIDATES.find(dir => existsSync(resources(dir)));
  if (!source) {
    throw new Error("No Firefox found. Set CANVASFOX_FIREFOX to its folder.");
  }
  const copy = join(root, ".firefox", mac ? "Firefox.app" : "firefox");
  if (!existsSync(join(resources(copy), "application.ini")) || version(copy) !== version(source)) {
    rmSync(copy, { recursive: true, force: true });
    cpSync(source, copy, { recursive: true, verbatimSymlinks: true });
  }
  const data = mkdtempSync(join(tmpdir(), "canvasfox-data-"));
  const [command, args] = windows
    ? ["powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(root, "installer", "windows.ps1"), "-Mode", "existing", "-FirefoxDir", copy]]
    : ["sh", [join(root, "installer", "unix.sh"), "existing", copy]];
  execFileSync(command, args, { env: { ...process.env, CANVASFOX_SOURCE: root, LOCALAPPDATA: data, HOME: data, XDG_DATA_HOME: data }, stdio: "pipe" });
  rmSync(data, { recursive: true, force: true });
  rmSync(join(resources(copy), "private_browsing.exe"), { force: true });
  mkdirSync(join(resources(copy), "distribution"), { recursive: true });
  writeFileSync(join(resources(copy), "distribution", "policies.json"), JSON.stringify({ policies: { DisableAppUpdate: true, DisableTelemetry: true } }));
  return windows ? join(copy, "firefox.exe") : mac ? join(copy, "Contents", "MacOS", "firefox") : join(copy, "firefox");
}

const freePort = () =>
  new Promise(resolve => {
    const server = net.createServer().listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

export async function launch(exe, { prefs = {}, helpers = "", headless = true } = {}) {
  const profile = mkdtempSync(join(tmpdir(), "canvasfox-profile-"));
  let child, client, exited;

  const start = async () => {
    const port = await freePort();
    const all = { "marionette.port": port, "browser.startup.page": 3, "datareporting.policy.dataSubmissionEnabled": false, "canvasfox.offline": true, ...prefs };
    writeFileSync(join(profile, "user.js"), Object.entries(all).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n"));
    const flags = ["-marionette", "-remote-allow-system-access", "-no-remote", ...(headless ? ["-headless"] : []), "-profile", profile];
    child = spawn(exe, windows ? [...flags, "-wait-for-browser"] : flags, { stdio: "ignore", env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1" } });
    exited = new Promise(r => child.once("exit", r));
    client = await connect(port);
    await client.send("WebDriver:NewSession");
    await client.send("WebDriver:SetTimeouts", { script: 60000 });
    await client.send("Marionette:SetContext", { value: "chrome" });
    await client.send("WebDriver:SetWindowRect", { x: 0, y: 0, width: 1400, height: 900 });
  };

  const kill = () => {
    try {
      windows ? execFileSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], { stdio: "ignore" }) : child.kill("SIGKILL");
    } catch {}
  };

  const stop = async () => {
    await client?.send("Marionette:Quit", { flags: ["eAttemptQuit"] }).catch(() => {});
    client?.end();
    const timer = setTimeout(kill, 20000);
    await exited;
    clearTimeout(timer);
  };

  await start().catch(error => {
    client?.end();
    kill();
    throw error;
  });
  return {
    run: async (fn, ...args) =>
      (await client.send("WebDriver:ExecuteScript", { script: `${helpers}\nreturn (${fn})(...arguments);`, args, sandbox: null })).value,
    screenshot: async id => {
      const element = await client.send("WebDriver:FindElement", { using: "css selector", value: `#${id}` });
      const [ref] = Object.values(element.value);
      return Buffer.from((await client.send("WebDriver:TakeScreenshot", { id: ref, full: false })).value, "base64");
    },
    async restart() {
      await stop();
      await start();
    },
    async close() {
      await stop();
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    },
  };
}
