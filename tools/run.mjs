import { launch, prepare } from "./browser.mjs";

await launch(prepare(), { headless: false, prefs: { "canvasfox.updates": false } });
console.log("Throwaway Canvasfox is running. Press Ctrl+C here after closing it.");
