import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { launch, prepare } from "./browser.mjs";

const pages = new URL("shots/pages/", import.meta.url);
const urls = readdirSync(pages)
  .sort()
  .map(name => `data:text/html;charset=utf-8,${encodeURIComponent(readFileSync(new URL(name, pages), "utf8"))}`);

const browser = await launch(prepare(), { prefs: { canvafox_hint: 3, "canvafox.updates": false, "canvafox.zoom": 100, "ui.systemUsesDarkTheme": 0 } });

const shot = async name => {
  await new Promise(r => setTimeout(r, 2500));
  writeFileSync(new URL(`../docs/${name}`, import.meta.url), await browser.screenshot("browser"));
};

try {
  await browser.run(async urls => {
    const principal = Services.scriptSecurityManager.getSystemPrincipal();
    const add = (url, parent) => gBrowser.addTab(url, { triggeringPrincipal: principal, ...(parent && { openerBrowser: parent.linkedBrowser }) });
    const initial = gBrowser.selectedTab;
    const guide = add(urls[0]);
    gBrowser.selectedTab = guide;
    gBrowser.removeTab(initial, { animate: false });
    const tides = add(urls[1], guide);
    const map = add(urls[2], tides);
    const stars = add(urls[3], guide);
    window.cvTabs = [guide, tides, map, stars, add(urls[4]), add(urls[5])];
    await new Promise(r => setTimeout(r, 3000));
    const app = ChromeUtils.importESModule("chrome://canvafox/content/Canvafox.sys.mjs").Canvafox.get(window);
    app.render();
    const ids = window.cvTabs.map(t => app.tabs.idOf(t));
    const { w, h } = app.model.cards.get(ids[0]);
    [[0, 0.14], [1, 0], [2, 0.16], [0, 1.72], [1, 1.62], [2, 1.62]].forEach(([col, row], i) => {
      Object.assign(app.model.cards.get(ids[i]), { x: col * (w + 260), y: row * h });
    });
    app.save(ids);
    const group = app.tabs.group(ids.slice(4));
    app.tabs.rename(group, "Saturday");
    while (app.tabs.groups()[0].color !== "orange") {
      app.tabs.recolor(group);
    }
    app.select(ids[0]);
    app.render();
    await app.camera.overview();
  }, urls);
  await shot("overview.png");
  await browser.run(async () => {
    const app = ChromeUtils.importESModule("chrome://canvafox/content/Canvafox.sys.mjs").Canvafox.get(window);
    await app.camera.focus(app.tabs.idOf(window.cvTabs[0]), 0.8);
  });
  await shot("focus.png");
} finally {
  await browser.close();
}
