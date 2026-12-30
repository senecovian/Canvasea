import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { launch, prepare } from "./browser.mjs";

const pages = new URL("shots/pages/", import.meta.url);
const urls = readdirSync(pages)
  .sort()
  .map(name => `data:text/html;charset=utf-8,${encodeURIComponent(readFileSync(new URL(name, pages), "utf8"))}`);

const browser = await launch(prepare(), { prefs: { canvasfox_hint: 9, "canvasfox.updates": false, "canvasfox.zoom": 100, "ui.systemUsesDarkTheme": 0 } });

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
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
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
    const card = i => app.model.cards.get(ids[i]);
    const draw = (name, ink, points) => {
      app.paint.act("tool", name);
      app.paint.act("ink", ink);
      app.paint.act("size", 4);
      app.ink.begin("sheet", ...points[0], 0.5, 5);
      points.slice(1).forEach(p => app.ink.extend(...p, 0.5));
      app.ink.end();
    };
    const ringed = card(2);
    const mid = card(1);
    draw("ellipse", "#e5484d", [[ringed.x - 70, ringed.y - 90], [ringed.x + ringed.w + 70, ringed.y + ringed.h + 90]]);
    draw("arrow", "#e5484d", [[mid.x + mid.w * 0.55, mid.y + mid.h + h * 0.42], [mid.x + mid.w * 0.85, mid.y + mid.h + h * 0.08]]);
    draw("pen", "#0a84ff", Array.from({ length: 80 }, (_, i) => [mid.x + i * 12, mid.y + mid.h + h * 0.5 + 40 * Math.sin(i / 5)]));
    await app.camera.overview();
  }, urls);
  await shot("overview.png");
  await browser.run(async () => {
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
    await app.camera.focus(app.tabs.idOf(window.cvTabs[0]), 0.8);
  });
  await shot("focus.png");
  await browser.run(async () => {
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
    const id = app.notes.create({ w: 560, h: 420, text: "Low tide is 06:12\nBring boots and the hand lens" });
    const draw = (name, ink, size, points) => {
      app.paint.act("tool", name);
      app.paint.act("ink", ink);
      app.paint.act("size", size);
      app.ink.begin(id, ...points[0], 0.5);
      points.slice(1).forEach(p => app.ink.extend(...p, 0.5));
      app.ink.end();
    };
    draw("marker", "#ffc53d", 4, [[16, 20], [170, 20]]);
    draw("pen", "#0a84ff", 4, Array.from({ length: 60 }, (_, i) => [30 + i * 8, 250 + 28 * Math.sin(i / 6)]));
    draw("pen", "#30a46c", 4, Array.from({ length: 60 }, (_, i) => [30 + i * 8, 300 + 22 * Math.sin(i / 7 + 1)]));
    draw("ellipse", "#e5484d", 4, [[300, 190], [420, 275]]);
    draw("arrow", "#e5484d", 4, [[470, 130], [400, 200]]);
    app.paint.act("tool", "pen");
    app.paint.act("ink", "#1d1d1f");
    await app.notes.focus(id);
  });
  await shot("notes.png");
  await browser.run(async () => {
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
    app.notes.activate(null);
    await app.camera.overview();
    app.commands.find();
    app.stage.finder.input.value = "ti";
    app.find.update();
  });
  await shot("find.png");
  await browser.run(() => {
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
    app.commands.settings();
  });
  await shot("settings.png");
  await browser.run(() => {
    const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
    app.commands.help();
  });
  await shot("help.png");
} finally {
  await browser.close();
}
