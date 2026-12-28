"use strict";

add_task(async function cards_follow_tabs() {
  const app = await setup();
  await app.transition.open();
  is(app.state, "open", "canvas opens");
  ok(!app.stage.root.hidden, "overlay visible");
  const tab = await addPage("One", "#fee");
  await addPage("Two", "#efe");
  app.render();
  is(app.cards.size, gBrowser.tabs.length, "one card per tab");
  is(app.state, "open", "background tabs keep canvas open");
  ok(!overlapping([...app.model.cards.values()]), "new cards do not overlap");
  const id = app.tabs.idOf(tab);
  await TestUtils.waitForCondition(() => app.cards.get(id).el.classList.contains("cv-has-shot"), "snapshot painted");
  BrowserTestUtils.removeTab(tab);
  app.render();
  is(app.cards.size, gBrowser.tabs.length, "card removed with tab");
});

add_task(async function focus_and_toggle() {
  const app = await setup();
  const tab = await addPage("Focus", "#eef");
  await app.transition.open();
  await app.transition.close(app.tabs.idOf(tab));
  is(gBrowser.selectedTab, tab, "card focus selects tab");
  is(app.state, "closed", "canvas closed");
  ok(app.stage.root.hidden, "overlay hidden");
  EventUtils.synthesizeKey(" ", { code: "Space", ctrlKey: true, shiftKey: true });
  await TestUtils.waitForCondition(() => app.state === "open", "shortcut opens canvas");
  EventUtils.synthesizeKey("KEY_Escape");
  await TestUtils.waitForCondition(() => app.state === "closed", "escape returns to tab");
  is(gBrowser.selectedTab, tab, "same tab");
});

add_task(async function group_tidy_close() {
  const app = await setup();
  const a = await addPage("A", "#fdd");
  const b = await addPage("B", "#dfd");
  await app.transition.open();
  const ids = [a, b].map(t => app.tabs.idOf(t));
  app.model.selection = new Set(ids);
  app.commands.group();
  ok(a.group, "native group created");
  is(a.group, b.group, "both grouped");
  app.render();
  is(app.stage.groups.childElementCount, 1, "group frame drawn");
  app.commands.tidy();
  ok(!overlapping([...app.model.cards.values()]), "tidy does not overlap");
  app.commands.ungroup();
  ok(!a.group && !b.group, "ungrouped");
  app.model.selection = new Set(ids);
  const count = gBrowser.tabs.length;
  app.commands.closeSelected();
  is(gBrowser.tabs.length, count - 2, "selected tabs closed");
  is(app.state, "open", "closing cards stays on canvas");
});

add_task(async function drag_resize_persist() {
  const app = await setup();
  const tab = await addPage("Drag", "#ffd");
  await app.transition.open();
  app.commands.tidy();
  app.commands.fitAll();
  await TestUtils.waitForTick();
  const id = app.tabs.idOf(tab);
  const el = app.cards.get(id).el;
  app.stage.world.classList.remove("cv-settle");
  const before = { ...app.model.cards.get(id) };
  const drag = (target, dx, dy) => {
    const x = target.offsetWidth / 2;
    const y = Math.min(10, target.offsetHeight / 2);
    EventUtils.synthesizeMouse(target, x, y, { type: "mousedown" });
    EventUtils.synthesizeMouse(target, x + dx, y + dy, { type: "mousemove", buttons: 1 });
    EventUtils.synthesizeMouse(target, x + dx, y + dy, { type: "mouseup" });
  };
  drag(el.querySelector(".cv-head"), 120, 60);
  const moved = app.model.cards.get(id);
  Assert.greater(moved.x, before.x, "card moved right");
  Assert.greater(moved.y, before.y, "card moved down");
  const { w, h } = app.stage.size();
  app.setCamera({ k: 0.6, x: w / 2 - (moved.x + moved.w) * 0.6, y: h / 2 - (moved.y + moved.h) * 0.6 });
  drag(el.querySelector(".cv-size"), 80, 50);
  Assert.greater(app.model.cards.get(id).w, before.w, "card resized");
  const stored = JSON.parse(SessionStore.getCustomTabValue(tab, "canvasea"));
  Assert.less(Math.abs(stored.x - app.model.cards.get(id).x), 0.01, "position persisted");
});

add_task(async function urlbar_navigation_and_new_tab() {
  const app = await setup();
  await app.transition.open();
  const loaded = BrowserTestUtils.browserLoaded(gBrowser.selectedBrowser);
  gURLBar.focus();
  gURLBar.value = "data:text/html,typed";
  EventUtils.synthesizeKey("KEY_Enter");
  await loaded;
  await TestUtils.waitForCondition(() => app.state === "closed", "urlbar navigation leaves canvas");
  await app.transition.open();
  const count = app.cards.size;
  app.commands.newTab();
  await TestUtils.waitForCondition(() => app.state === "closed", "new tab leaves canvas");
  is(app.cards.size, count + 1, "new tab got a card");
});

add_task(async function branding() {
  await setup();
  const brand = Services.strings.createBundle("chrome://branding/locale/brand.properties");
  is(brand.GetStringFromName("brandShortName"), "Canvasea", "product name");
  is(document.documentElement.getAttribute("icon"), "main-window", "window asks for our icon");
  const icon = PathUtils.join(Services.dirsvc.get("XCurProcD", Ci.nsIFile).path, "chrome", "icons", "default", "main-window.ico");
  ok(await IOUtils.exists(icon), "icon file installed");
});

add_task(async function input_ignored_while_opening() {
  const app = await setup();
  await app.transition.close(app.tabs.selectedId());
  const opening = app.transition.open();
  await TestUtils.waitForCondition(() => !app.stage.root.hidden, "overlay shown");
  if (app.state === "opening") {
    EventUtils.synthesizeMouseAtCenter(app.stage.root, { type: "mousedown" });
    is(app.model.selection.size, 0, "press during the zoom selects nothing");
    EventUtils.synthesizeMouseAtCenter(app.stage.root, { type: "mouseup" });
  }
  await opening;
});
