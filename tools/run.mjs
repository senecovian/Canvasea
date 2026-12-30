import { launch, prepare } from "./browser.mjs";

await launch(prepare(), { headless: false, prefs: { "canvafox.updates": false } });
console.log("Throwaway Canvafox is running. Press Ctrl+C here after closing it.");
