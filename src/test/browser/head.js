"use strict";

const { Canvasea } = ChromeUtils.importESModule("chrome://browser/content/canvasea/Canvasea.sys.mjs");

async function setup() {
  await SpecialPowers.pushPrefEnv({ set: [["ui.prefersReducedMotion", 1]] });
  const app = await TestUtils.waitForCondition(() => Canvasea.get(window), "app ready");
  registerCleanupFunction(async () => {
    await app.transition.close(app.tabs.selectedId());
    while (gBrowser.tabs.length > 1) {
      BrowserTestUtils.removeTab(gBrowser.tabs.at(-1));
    }
    app.model.home = null;
    app.render();
  });
  return app;
}

async function addPage(title, color) {
  const html = `<title>${title}</title><body style="margin:0;background:${color}"><h1 style="font:48px sans-serif;padding:40px">${title}</h1>`;
  const tab = BrowserTestUtils.addTab(gBrowser, `data:text/html,${encodeURIComponent(html)}`);
  await BrowserTestUtils.browserLoaded(tab.linkedBrowser);
  return tab;
}

const overlapping = rects =>
  rects.some((a, i) =>
    rects.slice(i + 1).some(b => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
  );
