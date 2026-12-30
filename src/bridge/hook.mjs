const SWITCHER = [
  "moz-src:///browser/components/tabbrowser/AsyncTabSwitcher.sys.mjs",
  "resource:///modules/AsyncTabSwitcher.sys.mjs",
];
let patched = false;

function patchSwitcher() {
  if (patched) {
    return;
  }
  for (const url of SWITCHER) {
    try {
      const { prototype } = ChromeUtils.importESModule(url).AsyncTabSwitcher;
      const original = prototype.shouldDeactivateDocShell;
      prototype.shouldDeactivateDocShell = function (browser) {
        return !this.tabbrowser.canvasBrowsers?.has(browser) && original.call(this, browser);
      };
      patched = true;
      return;
    } catch {}
  }
  throw new Error("Canvasfox: tab switcher not found");
}

export function hookTabbrowser(win) {
  const { gBrowser } = win;
  patchSwitcher();
  const kept = new Set();
  const original = gBrowser.shouldActivateDocShell.bind(gBrowser);
  gBrowser.canvasBrowsers = kept;
  gBrowser.shouldActivateDocShell = browser => kept.has(browser) || original(browser);
}
