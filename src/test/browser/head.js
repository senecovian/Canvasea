"use strict";

const { Canvasea } = ChromeUtils.importESModule("chrome://canvasea/content/Canvasea.sys.mjs");

async function setup() {
  await SpecialPowers.pushPrefEnv({ set: [["ui.prefersReducedMotion", 1], ["canvasea_hint", 3]] });
  const app = await TestUtils.waitForCondition(() => Canvasea.get(window), "app ready");
  registerCurrentTaskCleanup(app);
  app.render();
  await app.camera.focus(app.tabs.selectedId());
  return app;
}

function registerCurrentTaskCleanup(app) {
  registerCleanupFunction(() => {
    while (gBrowser.tabs.length > 1) {
      BrowserTestUtils.removeTab(gBrowser.tabs.at(-1));
    }
    app.render();
  });
}

async function addPage(title, color, options = {}) {
  const html = `<title>${title}</title><body style="margin:0;height:3000px;background:${color}"><h1 style="font:48px sans-serif;padding:40px">${title}</h1>`;
  const tab = BrowserTestUtils.addTab(gBrowser, `data:text/html,${encodeURIComponent(html)}`, options);
  await BrowserTestUtils.browserLoaded(tab.linkedBrowser);
  return tab;
}

const panelOf = tab => document.getElementById(tab.linkedPanel);

const overlapping = rects =>
  rects.some((a, i) =>
    rects.slice(i + 1).some(b => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
  );
