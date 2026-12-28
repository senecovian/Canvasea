import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { ico, png, svg } from "./icon.mjs";

const PNG = {
  "default16.png": 16,
  "default22.png": 22,
  "default24.png": 24,
  "default32.png": 32,
  "default48.png": 48,
  "default64.png": 64,
  "default128.png": 128,
  "default256.png": 256,
  "content/about-logo.png": 192,
  "content/about-logo@2x.png": 384,
  "content/about-logo-private.png": 192,
  "content/about-logo-private@2x.png": 384,
  "content/about.png": [300, 236],
  "VisualElements_150.png": 300,
  "VisualElements_70.png": 142,
  "PrivateBrowsing_150.png": 300,
  "PrivateBrowsing_70.png": 142,
};

const wordmark = fill =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 99"><text x="186" y="74" text-anchor="middle" textLength="352" lengthAdjust="spacingAndGlyphs" font-family="'Segoe UI Variable Display','Segoe UI',system-ui,sans-serif" font-size="78" font-weight="600" fill="${fill}">Canvasea</text></svg>\n`;

export function generated() {
  return {
    ...Object.fromEntries(Object.entries(PNG).map(([name, size]) => [name, png(...[size].flat())])),
    "main-window.ico": ico(),
    "firefox.ico": ico(),
    "firefox64.ico": ico([64]),
    "content/about-logo.svg": Buffer.from(svg()),
    "content/about-wordmark.svg": Buffer.from(wordmark("context-fill black")),
    "content/firefox-wordmark.svg": Buffer.from(wordmark("context-fill light-dark(#1d1d1f, #f5f5f7)")),
  };
}

export function brand(engine, overlay, walk) {
  const base = join(engine, "browser", "branding", "unofficial");
  const target = join(engine, "browser", "branding", "canvasea");
  const tree = dir => Object.fromEntries(walk(dir).map(f => [relative(dir, f).replaceAll("\\", "/"), readFileSync(f)]));
  const files = { ...tree(base), ...tree(overlay), ...generated() };
  for (const [name, body] of Object.entries(files)) {
    const path = join(target, name);
    if (!existsSync(path) || !readFileSync(path).equals(body)) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, body);
    }
  }
}
