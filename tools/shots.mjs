import { writeFileSync } from "node:fs";
import { launch, prepare } from "./browser.mjs";

const SITES = [
  "https://en.wikipedia.org/wiki/Mars",
  "https://en.wikipedia.org/wiki/Olympus_Mons",
  "https://en.wikipedia.org/wiki/Valles_Marineris",
  "https://en.wikipedia.org/wiki/Curiosity_(rover)",
  "https://science.nasa.gov/mars/",
  "https://www.firefox.com/en-US/",
];
const HIDE = "#siteNotice, #centralNotice, .frb, #frb-inline, .mw-dismissable-notice, #onetrust-consent-sdk, .moz-consent-banner, .m24-c-banner { display: none !important; }";
const prefs = {
  canvasfox_hint: 9,
  "canvasfox.updates": false,
  "canvasfox.theme": "dark",
  "canvasfox.zoom": 100,
  "cookiebanners.service.mode": 1,
  "intl.accept_languages": "en-US, en",
  "layout.css.prefers-color-scheme.content-override": 1,
  "media.autoplay.default": 5,
  "permissions.default.desktop-notification": 2,
  "permissions.default.geo": 2,
};
const helpers = `
const app = ChromeUtils.importESModule("chrome://canvasfox/content/Canvasfox.sys.mjs").Canvasfox.get(window);
const ids = (window.cvTabs ?? []).map(t => app.tabs.idOf(t));
const card = i => app.model.cards.get(ids[i]);
const draw = (home, name, ink, points, size = 4) => {
  app.paint.act("tool", name);
  app.paint.act("ink", ink);
  app.paint.act("size", size);
  app.ink.begin(home, ...points[0], 0.5, home === "sheet" ? 5 : 1);
  points.slice(1).forEach(p => app.ink.extend(...p, 0.5));
  app.ink.end();
};
`;

const browser = await launch(prepare(), { prefs, helpers });
const wait = ms => new Promise(r => setTimeout(r, ms));

const shot = async name => {
  await wait(1500);
  const png = (await browser.screenshot("browser")).toString("base64");
  const webp = await browser.run(async png => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality: 0.9 })).arrayBuffer());
    return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
  }, png);
  writeFileSync(new URL(`../docs/${name}.webp`, import.meta.url), Buffer.from(webp, "base64"));
};

try {
  const failed = await browser.run(async (sites, hide) => {
    const sheets = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
    sheets.loadAndRegisterSheet(Services.io.newURI("data:text/css," + encodeURIComponent(hide)), sheets.USER_SHEET);
    const principal = Services.scriptSecurityManager.createNullPrincipal({});
    const initial = gBrowser.selectedTab;
    const parents = [null, 0, 1, 0];
    window.cvTabs = [];
    sites.forEach((url, i) => {
      const parent = window.cvTabs[parents[i]];
      window.cvTabs.push(gBrowser.addTab(url, { triggeringPrincipal: principal, ...(parent && { openerBrowser: parent.linkedBrowser }) }));
    });
    gBrowser.selectedTab = window.cvTabs[0];
    gBrowser.removeTab(initial, { animate: false });
    const until = Date.now() + 35000;
    const loading = () => window.cvTabs.filter(t => t.hasAttribute("busy") || t.linkedBrowser.currentURI.spec === "about:blank");
    await new Promise(r => setTimeout(r, 1500));
    while (loading().length && Date.now() < until) {
      await new Promise(r => setTimeout(r, 200));
    }
    return window.cvTabs.filter(t => /^about:(blank|neterror|certerror)/.test(t.linkedBrowser.currentURI.spec) || t.linkedBrowser.documentURI.spec.startsWith("about:")).map(t => t.label);
  }, SITES, HIDE);
  if (failed.length) {
    throw new Error(`did not load: ${failed.join(", ")}`);
  }

  await browser.run(async () => {
    app.render();
    const { w, h } = card(0);
    [[0, 0.14], [1, 0], [2, 0.16], [0, 1.72], [1, 1.62], [2, 1.62]].forEach(([col, row], i) => Object.assign(card(i), { x: col * (w + 560), y: row * h }));
    card(1).via = "Olympus Mons";
    card(2).via = "Valles Marineris";
    card(3).via = "Curiosity";
    app.save(ids);
    const group = app.tabs.group(ids.slice(4));
    app.tabs.rename(group, "To read");
    while (app.tabs.groups()[0].color !== "orange") {
      app.tabs.recolor(group);
    }
    app.select(ids[0]);
    app.render();
    const ringed = card(2);
    draw("sheet", "ellipse", "#e5484d", [[ringed.x - 70, ringed.y - 90], [ringed.x + ringed.w + 70, ringed.y + ringed.h + 90]]);
    await app.camera.overview();
  });
  await wait(4000);
  await shot("overview");

  await browser.run(async () => {
    const { x, y, w, h } = card(1);
    const size = app.stage.size();
    const k = 0.5;
    gBrowser.selectedTab = window.cvTabs[1];
    app.camera.set({ x: size.w / 2 - (x + w / 2) * k, y: size.h * 0.5 - (y + h / 2) * k, k });
    app.render();
  });
  await shot("trail");

  await browser.run(async () => {
    const id = app.notes.create({ w: 560, h: 420, text: "Mars has the tallest volcano\nOlympus Mons 21.9 km, Everest 8.8 km" });
    draw(id, "marker", "#ffc53d", [[14, 25], [205, 25]]);
    draw(id, "pen", "#e5484d", [[40, 370], [110, 340], [180, 280], [240, 190], [265, 180], [290, 190], [350, 280], [420, 340], [500, 370]]);
    draw(id, "pen", "#0a84ff", [[380, 370], [410, 335], [430, 300], [450, 335], [480, 370]]);
    draw(id, "line", "#8d8d8d", [[24, 372], [536, 372]]);
    draw(id, "arrow", "#30a46c", [[330, 130], [280, 172]]);
    app.paint.act("tool", "pen");
    app.paint.act("ink", "#1d1d1f");
    await app.notes.focus(id);
  });
  await shot("notes");

  await browser.run(async () => {
    app.notes.activate(null);
    await app.camera.overview();
    app.commands.find();
    app.stage.finder.input.value = "mars";
    app.find.update();
  });
  await shot("find");
} finally {
  await browser.close();
}
