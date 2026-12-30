import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, prepare } from "./browser.mjs";

const exe = prepare();
if (process.platform === "win32") {
  const icons = join(dirname(exe), "browser", "chrome", "icons", "default");
  mkdirSync(icons, { recursive: true });
  cpSync(fileURLToPath(new URL("../installer/canvasfox.ico", import.meta.url)), join(icons, "main-window.ico"));
}
await launch(exe, { headless: false, prefs: { "canvasfox.updates": false } });
console.log("Throwaway Canvasfox is running. Press Ctrl+C here after closing it.");
