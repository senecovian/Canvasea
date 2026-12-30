import { launch, prepare } from "./browser.mjs";

await launch(prepare(), { headless: false });
console.log("Throwaway Canvasea is running. Press Ctrl+C here after closing it.");
