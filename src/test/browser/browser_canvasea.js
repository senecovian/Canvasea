"use strict";

add_task(async function pages_are_live_and_full_size() {
  const app = await setup();
  const tab = await addPage("One", "#fee");
  app.render();
  is(app.cards.size, gBrowser.tabs.length, "one card per tab");
  ok(!overlapping([...app.model.cards.values()]), "no overlap");
  await app.camera.focus(app.tabs.idOf(tab));
  is(app.model.camera.k, 0.8, "focus is 80%");
  const page = panelOf(tab).getBoundingClientRect();
  const view = gBrowser.tabbox.getBoundingClientRect();
  Assert.less(Math.abs(page.width - view.width * 0.8), 2, "page is 80% of the window");
  Assert.less(Math.abs(page.x - view.x - view.width * 0.1), 2, "page centred");
  app.commands.actual();
  is(app.model.camera.k, 1, "toggles to full size");
  app.camera.zoom(0.6);
  ok(panelOf(tab).classList.contains("cv-page"), "live while zoomed out");
  ok(gBrowser.canvasBrowsers.has(tab.linkedBrowser), "kept rendering");
});

add_task(async function page_input_and_canvas_zoom() {
  const app = await setup();
  const first = gBrowser.selectedTab;
  const tab = await addPage("Two", "#efe");
  app.render();
  app.camera.set({ k: 0.55, x: 20, y: 60 });
  app.camera.fly(app.camera.at(app.tabs.idOf(first)));
  await app.camera.overview();
  app.camera.zoom(0.55 / app.model.camera.k);
  app.model.cards.get(app.tabs.idOf(tab)).x = app.model.cards.get(app.tabs.idOf(first)).x + 1400;
  app.render();
  const box = panelOf(tab).getBoundingClientRect();
  const view = gBrowser.tabbox.getBoundingClientRect();
  app.camera.set({ ...app.model.camera, x: app.model.camera.x - (box.x - view.x) + 40 });
  EventUtils.synthesizeMouse(tab.linkedBrowser, 60, 60, {});
  is(gBrowser.selectedTab, tab, "clicking a page selects its tab");
  const k = app.model.camera.k;
  EventUtils.synthesizeWheel(tab.linkedBrowser, 60, 60, { ctrlKey: true, deltaY: -40, deltaMode: WheelEvent.DOM_DELTA_PIXEL });
  await TestUtils.waitForCondition(() => app.model.camera.k > k, "ctrl+wheel over a page zooms the canvas");
});

add_task(async function group_tidy_trail_close() {
  const app = await setup();
  const a = await addPage("A", "#fdd");
  const b = await addPage("B", "#dfd", { openerBrowser: a.linkedBrowser });
  app.render();
  const ids = [a, b].map(t => app.tabs.idOf(t));
  is(app.model.cards.get(ids[1]).from, app.model.cards.get(ids[0]).uid, "child remembers parent");
  is(app.stage.links.el.querySelectorAll(".cv-link").length, 1, "arrow drawn");
  app.model.selection = new Set(ids);
  app.commands.group();
  ok(a.group && a.group === b.group, "native group");
  app.commands.tidy();
  ok(!overlapping([...app.model.cards.values()]), "tidy does not overlap");
  app.commands.ungroup();
  app.model.selection = new Set(ids);
  const count = gBrowser.tabs.length;
  app.commands.closeSelected();
  is(gBrowser.tabs.length, count - 2, "closed");
});

add_task(async function move_resize_persist() {
  const app = await setup();
  const tab = await addPage("Drag", "#ffd");
  app.render();
  const id = app.tabs.idOf(tab);
  await app.camera.focus(id);
  app.camera.set({ ...app.model.camera, k: 0.6, x: app.model.camera.x * 0.6 + 100, y: app.model.camera.y * 0.6 + 100 });
  const card = app.model.cards.get(id);
  app.camera.set({ k: 0.6, x: 60 - card.x * 0.6, y: 60 - card.y * 0.6 });
  const before = { ...card };
  const drag = (target, dx, dy) => {
    EventUtils.synthesizeMouse(target, 8, 8, { type: "mousedown" });
    EventUtils.synthesizeMouse(target, 8 + dx, 8 + dy, { type: "mousemove", buttons: 1 });
    EventUtils.synthesizeMouse(target, 8, 8, { type: "mouseup" });
  };
  drag(app.cards.get(id).head, 90, 45);
  Assert.greater(app.model.cards.get(id).x, before.x, "moved");
  drag(app.cards.get(id).size, -60, -40);
  Assert.less(app.model.cards.get(id).w, before.w, "resized");
  const stored = JSON.parse(SessionStore.getCustomTabValue(tab, "canvasea"));
  Assert.less(Math.abs(stored.x - app.model.cards.get(id).x), 0.01, "persisted");
});

add_task(async function branding() {
  const brand = Services.strings.createBundle("chrome://branding/locale/brand.properties");
  is(brand.GetStringFromName("brandShortName"), "Canvasea", "product name");
  is(document.documentElement.getAttribute("icon"), "main-window", "window asks for our icon");
});

add_task(async function wheel_scrolls_pages_at_any_zoom() {
  const app = await setup();
  const tab = await addPage("Scroll", "#eef");
  app.render();
  const id = app.tabs.idOf(tab);
  const scroll = () => SpecialPowers.spawn(tab.linkedBrowser, [], () => content.scrollY);
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (const k of [0.8, 0.3]) {
    await app.camera.focus(id, k);
    await SpecialPowers.spawn(tab.linkedBrowser, [], () => content.scrollTo(0, 0));
    await frame();
    const camera = { ...app.model.camera };
    const target = k < 0.45 ? app.cards.get(id).shield : tab.linkedBrowser;
    const box = target.getBoundingClientRect();
    EventUtils.synthesizeWheel(target, box.width / 2, box.height / 2, { deltaY: 200, deltaMode: WheelEvent.DOM_DELTA_PIXEL });
    await TestUtils.waitForCondition(async () => (await scroll()) > 0, `page scrolls at ${k}`);
    Assert.deepEqual(app.model.camera, camera, `canvas stays put at ${k}`);
  }
});

add_task(async function settings_apply_live() {
  const app = await setup();
  await SpecialPowers.pushPrefEnv({ set: [["canvasea.zoom", 90], ["canvasea.toolbar", "auto"]] });
  await TestUtils.waitForCondition(() => app.model.camera.k === 0.9, "page zoom applied");
  app.commands.settings();
  ok(!app.stage.panel.el.hidden, "panel opens");
  app.stage.panel.el.querySelector(`[data-set="toolbar"][data-value='"hide"']`).click();
  is(Services.prefs.getStringPref("canvasea.toolbar"), "hide", "saved");
  ok(gBrowser.tabbox.classList.contains("cv-tuck"), "toolbar tucked");
  EventUtils.synthesizeKey("KEY_Escape");
  ok(app.stage.panel.el.hidden, "escape closes");
  Services.prefs.clearUserPref("canvasea.toolbar");
});
