import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, prepare } from "../../tools/browser.mjs";

const helpers = readFileSync(new URL("helpers.js", import.meta.url), "utf8");
const prefs = { "browser.download.folderList": 2, "browser.download.dir": join(tmpdir(), "canvasfox-test-downloads"), "ui.prefersReducedMotion": 1, canvasfox_hint: 9, "canvasfox.undoBar": true, "canvasfox.brand": true, "canvasfox.ghost": 0 };

describe("canvasfox on official Firefox", () => {
  let browser;
  before(async () => {
    browser = await launch(prepare(), { prefs, helpers });
    await browser.run(() => waitFor(() => app, "app ready"));
  }, { timeout: 180000 });
  after(() => browser?.close());
  beforeEach(() =>
    browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", false);
      Services.prefs.setStringPref("canvasfox.linkTabs", "tab");
      while (gBrowser.tabs.length > 1) {
        gBrowser.removeTab(gBrowser.tabs.at(-1), { animate: false });
      }
      app.model.selection.clear();
      app.stage.toast.close();
      app.render();
      await app.camera.focus(app.tabs.selectedId());
    })
  );

  it("shows live full-size pages at 85%", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("One", "#fee");
      app.render();
      await app.camera.focus(app.tabs.idOf(tab));
      await frames();
      const page = panelOf(tab).getBoundingClientRect();
      const view = gBrowser.tabbox.getBoundingClientRect();
      const cards = [...app.model.cards.values()];
      const overlap = cards.some((a, i) => cards.slice(i + 1).some(b => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h));
      const k = app.model.camera.k;
      app.commands.actual();
      const full = app.model.camera.k;
      app.camera.zoom(0.6);
      return { cards: app.cards.size, overlap, k, full, width: page.width / view.width, left: (page.x - view.x) / view.width, live: panelOf(tab).classList.contains("cv-page") && gBrowser.canvasBrowsers.has(tab.linkedBrowser) };
    });
    assert.deepEqual([r.cards, r.overlap, r.k, r.full, r.live], [2, false, 0.85, 1, true]);
    assert.ok(Math.abs(r.width - 0.85) < 0.01 && Math.abs(r.left - 0.075) < 0.01, JSON.stringify(r));
  });

  it("takes clicks and ctrl+wheel over a page", async () => {
    await browser.run(async () => {
      const first = gBrowser.selectedTab;
      const tab = await addPage("Two", "#efe");
      app.render();
      app.model.cards.get(app.tabs.idOf(tab)).x = app.model.cards.get(app.tabs.idOf(first)).x + 1500;
      app.render();
      app.camera.set({ ...app.model.camera, k: 0.55 });
      const view = gBrowser.tabbox.getBoundingClientRect();
      app.camera.set({ ...app.model.camera, x: app.model.camera.x - (panelOf(tab).getBoundingClientRect().x - view.x) + 40 });
      await frames();
      click(tab.linkedBrowser, 60, 60);
      await waitFor(() => gBrowser.selectedTab === tab, "click selects the page");
      const k = app.model.camera.k;
      wheel(tab.linkedBrowser, -40, true);
      await waitFor(() => app.model.camera.k > k, "ctrl+wheel zooms the canvas");
    });
  });

  it("scrolls pages at any zoom", async () => {
    await browser.run(async () => {
      const tab = await addPage("Scroll", "#eef");
      app.render();
      const id = app.tabs.idOf(tab);
      for (const k of [0.8, 0.3]) {
        await app.camera.focus(id, k);
        await frames();
        const before = { ...app.model.camera };
        const from = tab.label;
        wheel(k < 0.45 ? app.cards.get(id).shield : tab.linkedBrowser, 200);
        await waitFor(() => tab.label !== from && tab.label !== "y0", `page scrolls at ${k}`);
        if (JSON.stringify(app.model.camera) !== JSON.stringify(before)) {
          throw new Error(`canvas moved at ${k}`);
        }
      }
    });
  });

  it("groups, tidies, links and closes", async () => {
    const r = await browser.run(async () => {
      const a = await addPage("A", "#fdd");
      const b = await addPage("B", "#dfd", a);
      app.render();
      const ids = [a, b].map(t => app.tabs.idOf(t));
      const linked = app.model.cards.get(ids[1]).from === app.model.cards.get(ids[0]).uid;
      const arrows = app.stage.links.el.querySelectorAll(".cv-link").length;
      app.model.selection = new Set(ids);
      app.commands.group();
      const grouped = !!a.group && a.group === b.group;
      app.commands.tidy();
      app.commands.ungroup();
      app.model.selection = new Set(ids);
      app.commands.deleteSelected();
      return { linked, arrows, grouped, tabs: gBrowser.tabs.length };
    });
    assert.deepEqual(r, { linked: true, arrows: 1, grouped: true, tabs: 1 });
  });

  it("returns to the compensated page zoom after passing full size", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Zoom", "#fee");
      app.render();
      const id = app.tabs.idOf(tab);
      const z = async () => {
        await frames();
        return Math.round(app.panels.zoomOf(tab) * 100);
      };
      await app.camera.focus(id, 1);
      const full = await z();
      app.camera.set({ ...app.model.camera, k: 0.7 });
      return [full, await z()];
    });
    assert.deepEqual(r, [100, 118]);
  });

  it("goes back and forward from the page header without moving the view", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Here", "#efe");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const button = step => app.cards.get(id).head.querySelector(`[data-nav="${step}"]`);
      const fresh = button("back").disabled && button("forward").disabled;
      tab.linkedBrowser.loadURI(Services.io.newURI("data:text/html,<title>There</title>there"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => tab.label === "There" && !button("back").disabled, "back offered");
      const camera = JSON.stringify(app.model.camera);
      button("back").click();
      await waitFor(() => tab.label === "Here" && !button("forward").disabled, "went back");
      button("forward").click();
      await waitFor(() => tab.label === "There", "went forward");
      return { fresh, still: camera === JSON.stringify(app.model.camera) };
    });
    assert.deepEqual(r, { fresh: true, still: true });
  });

  it("steps out of a page to the view it was entered from, and back", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Came", "#fdd");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const card = app.model.cards.get(id);
      const { w, h } = app.stage.size();
      app.camera.set({ k: 0.6, x: w / 2 - (card.x + card.w / 2) * 0.6, y: h / 2 - (card.y + card.h / 2) * 0.6 });
      const seen = () => ["x", "y", "k"].map(key => app.model.camera[key]).join();
      const entered = seen();
      await app.camera.focus(id);
      await frames();
      const offered = app.cards.get(id).head.querySelector(".cv-out").getBoundingClientRect().width > 0;
      await app.commands.toggle();
      const back = seen() === entered;
      await app.commands.toggle();
      const again = app.model.camera.k;
      app.camera.set({ k: 0.6, x: w / 2 - (card.x + card.w / 2) * 0.6, y: h / 2 - (card.y + card.h / 2) * 0.6 });
      await frames();
      const button = app.cards.get(id).head.querySelector(".cv-out");
      const shown = button.getBoundingClientRect().width > 0 && getComputedStyle(button).backgroundImage.includes("fullscreen.svg");
      button.click();
      await waitFor(() => app.model.camera.k === 0.85, "expanded");
      return { offered, back, again, shown };
    });
    assert.deepEqual(r, { offered: true, back: true, again: 0.85, shown: true });
  });

  it("always steps clearly out of a page, however it was zoomed", async () => {
    const r = await browser.run(async () => {
      const { w, h } = app.stage.size();
      const out = async id => {
        const from = app.model.camera.k;
        app.cards.get(id).head.querySelector(".cv-out").click();
        await sleep(100);
        const { x, y, k } = app.model.camera;
        const c = app.model.cards.get(id);
        const seen = Math.abs((c.x + c.w / 2) * k + x - w / 2) < w / 2 && Math.abs((c.y + c.h / 2) * k + y - h / 2) < h / 2;
        return k <= from * 0.8 && seen;
      };
      const only = app.tabs.selectedId();
      const alone = await out(only);
      await app.commands.toggle();
      const inside = app.model.camera.k === 0.85;
      const id = app.tabs.idOf(await addPage("Wheel", "#efe"));
      app.render();
      await app.camera.focus(id);
      const c = app.model.cards.get(id);
      const start = { k: 0.4, x: w / 2 - (c.x + c.w / 2) * 0.4, y: h / 2 - (c.y + c.h / 2) * 0.4 };
      app.camera.set(start);
      await sleep(600);
      for (let i = 0; i < 9; i++) {
        app.camera.zoom(1.12, { x: w / 2, y: h / 2 });
        await sleep(20);
      }
      const full = app.model.camera.k;
      const wheeled = await out(id);
      const returned = Math.abs(app.model.camera.k - 0.4) < 0.001;
      app.camera.set(app.camera.at(id, 0.75));
      await sleep(600);
      await app.camera.focus(id);
      const near = await out(id);
      return { alone, inside, full, wheeled, returned, near };
    });
    assert.deepEqual(r, { alone: true, inside: true, full: 1, wheeled: true, returned: true, near: true });
  });

  it("pans the canvas when a page is dragged to the edge", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Edge", "#ffd");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const card = app.model.cards.get(id);
      app.camera.set({ k: 0.5, x: 200 - card.x * 0.5, y: 200 - card.y * 0.5 });
      await frames();
      const from = app.model.camera.x;
      const title = app.cards.get(id).head.querySelector(".cv-title");
      const [, y] = at(title, 4, 8);
      const edge = gBrowser.tabbox.getBoundingClientRect().right - 2;
      mouse(title, "mousedown", 4, 8);
      window.synthesizeMouseEvent("mousemove", edge, y, { buttons: 1 }, { isDOMEventSynthesized: true });
      await sleep(600);
      window.synthesizeMouseEvent("mouseup", edge, y, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: true });
      const right = (card.x + card.w) * 0.5 + app.model.camera.x;
      return { panned: from - app.model.camera.x > 100, followed: Math.abs(right - app.stage.size().w) < 2 };
    });
    assert.deepEqual(r, { panned: true, followed: true });
  });

  it("starts a pan whose first move already left the canvas", async () => {
    const r = await browser.run(async () => {
      await app.camera.overview();
      await frames();
      const from = app.model.camera.y;
      const box = gBrowser.tabbox.getBoundingClientRect();
      mouse(app.stage.under, "mousedown", 20, 20);
      window.synthesizeMouseEvent("mousemove", box.left + 20, box.top - 10, { buttons: 1 }, { isDOMEventSynthesized: true });
      const moved = app.model.camera.y - from;
      window.synthesizeMouseEvent("mouseup", box.left + 20, box.top - 10, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: true });
      return moved;
    });
    assert.equal(r, -30);
  });

  it("pans the canvas when the selection box reaches the edge", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Box", "#ddf");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const card = app.model.cards.get(id);
      app.camera.set({ k: 0.5, x: 200 - card.x * 0.5, y: 200 - card.y * 0.5 });
      app.model.selection.clear();
      await frames();
      const from = app.model.camera.x;
      const box = gBrowser.tabbox.getBoundingClientRect();
      const drag = (type, x, y) => window.synthesizeMouseEvent(type, x, y, { button: 0, buttons: type === "mouseup" ? 0 : 1, modifiers: type === "mouseup" ? 0 : Event.SHIFT_MASK }, { isDOMEventSynthesized: true });
      drag("mousedown", box.left + 100, box.top + 100);
      drag("mousemove", box.right - 2, box.top + 400);
      await sleep(600);
      const marquee = document.querySelector(".cv-marquee").getBoundingClientRect();
      drag("mouseup", box.right - 2, box.top + 400);
      const panned = from - app.model.camera.x;
      return { panned: panned > 100, anchored: Math.abs(marquee.left - (box.left + 100 - panned)) < 40, picked: app.model.selection.has(id) };
    });
    assert.deepEqual(r, { panned: true, anchored: true, picked: true });
  });

  it("leaves the camera alone at the edge when edge panning is off", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.edgePan", false);
      const tab = await addPage("Still", "#ffd");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const card = app.model.cards.get(id);
      app.camera.set({ k: 0.5, x: 200 - card.x * 0.5, y: 200 - card.y * 0.5 });
      await frames();
      const from = app.model.camera.x;
      const title = app.cards.get(id).head.querySelector(".cv-title");
      const [, y] = at(title, 4, 8);
      const edge = gBrowser.tabbox.getBoundingClientRect().right - 2;
      mouse(title, "mousedown", 4, 8);
      window.synthesizeMouseEvent("mousemove", edge, y, { buttons: 1 }, { isDOMEventSynthesized: true });
      await sleep(400);
      window.synthesizeMouseEvent("mouseup", edge, y, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: true });
      const still = app.model.camera.x === from;
      Services.prefs.clearUserPref("canvasfox.edgePan");
      return still;
    });
    assert.equal(r, true);
  });

  it("sends a far click into the page until it is small enough to show its label", async () => {
    const r = await browser.run(async () => {
      const html = `<title>Far</title><body style="margin:0;height:100vh" onmousedown="document.title=event.isTrusted&&navigator.userActivation.isActive?'hit':'weak'">`;
      const tab = gBrowser.addTab(`data:text/html,${encodeURIComponent(html)}`, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => tab.label === "Far", "far page");
      app.render();
      const id = app.tabs.idOf(tab);
      const press = async k => {
        tab.linkedBrowser.reload();
        await waitFor(() => tab.label === "Far", "fresh page");
        await app.camera.focus(id);
        const card = app.model.cards.get(id);
        const { w, h } = app.stage.size();
        app.camera.set({ k, x: w / 2 - (card.x + card.w / 2) * k, y: h / 2 - (card.y + card.h / 2) * k });
        app.stage.under.focus();
        await frames();
        await sleep(200);
        const box = gBrowser.tabbox.getBoundingClientRect();
        for (const type of ["mousedown", "mouseup"]) {
          window.synthesizeMouseEvent(type, box.left + w / 2, box.top + h / 2 - 40, { button: 0, buttons: type === "mouseup" ? 0 : 1, clickCount: 1 }, { isDOMEventSynthesized: true });
        }
        await sleep(600);
        return [tab.label, app.model.camera.k];
      };
      const used = await press(0.35);
      const small = await press(0.2);
      Services.prefs.setBoolPref("canvasfox.farClick", false);
      const off = await press(0.35);
      Services.prefs.clearUserPref("canvasfox.farClick");
      return { used, small, off };
    });
    assert.deepEqual(r, { used: ["hit", 0.35], small: ["Far", 0.85], off: ["Far", 0.85] });
  });

  it("keeps a moved page on screen and pans under it", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Out", "#dff");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const card = app.model.cards.get(id);
      const box = gBrowser.tabbox.getBoundingClientRect();
      app.camera.set({ k: 0.5, x: box.width - (card.x + card.w) * 0.5 - 20, y: 200 - card.y * 0.5 });
      await frames();
      const from = app.model.camera.x;
      const title = app.cards.get(id).head.querySelector(".cv-title");
      const [x, y] = at(title, 4, 8);
      mouse(title, "mousedown", 4, 8);
      window.synthesizeMouseEvent("mousemove", x + 150, y, { buttons: 1 }, { isDOMEventSynthesized: true });
      const inside = x + 150 < box.right - 36;
      await sleep(500);
      const panned = from - app.model.camera.x > 50;
      const seen = app.cards.get(id).frame.getBoundingClientRect();
      const held = Math.abs(seen.right - box.right) < 4;
      const calm = app.steady && !document.querySelector(".cv-guide");
      window.synthesizeMouseEvent("mouseup", x + 150, y, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: true });
      return { inside, panned, held, calm, over: !app.steady };
    });
    assert.deepEqual(r, { inside: true, panned: true, held: true, calm: true, over: true });
  });

  it("keeps canvas gestures on a zoomed out page that takes clicks", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Keep", "#fef");
      app.render();
      const id = app.tabs.idOf(tab);
      const run = async name => {
        await app.camera.focus(id);
        const card = app.model.cards.get(id);
        const { w, h } = app.stage.size();
        app.camera.set({ k: 0.35, x: w / 2 - (card.x + card.w / 2) * 0.35, y: h / 2 - (card.y + card.h / 2) * 0.35 });
        app.model.selection.clear();
        app.stage.under.focus();
        app.render();
        await sleep(300);
        const box = gBrowser.tabbox.getBoundingClientRect();
        const send = (type, dx, button, buttons, modifiers = 0) => window.synthesizeMouseEvent(type, box.left + w / 2 + dx, box.top + h / 2 - 30, { button, buttons, modifiers, clickCount: 1 }, { isDOMEventSynthesized: true });
        const camera = app.model.camera.x;
        const place = card.x;
        const button = name === "middle" ? 1 : name === "menu" ? 2 : 0;
        const buttons = [1, 4, 2][button];
        const keys = name === "shift" ? Event.SHIFT_MASK : 0;
        app.spaceHeld = name === "space";
        send("mousedown", 0, button, buttons, keys);
        await frames();
        if (name === "menu") {
          send("contextmenu", 0, 2, 2);
        } else if (name !== "shift") {
          send("mousemove", 60, button, buttons);
          await frames();
          send("mousemove", 120, button, buttons);
          await frames();
        }
        send("mouseup", name === "shift" || name === "menu" ? 0 : 120, button, 0, keys);
        await sleep(400);
        app.spaceHeld = false;
        const popup = document.getElementById("canvasfox-menu");
        const out = { panned: app.model.camera.x !== camera, moved: card.x !== place, selected: app.model.selection.has(id), menu: !!popup };
        popup?.hidePopup();
        return out;
      };
      const out = {};
      for (const name of ["left", "middle", "space", "shift", "menu"]) {
        out[name] = await run(name);
      }
      return out;
    });
    assert.deepEqual(r, {
      left: { panned: false, moved: true, selected: true, menu: false },
      middle: { panned: true, moved: false, selected: false, menu: false },
      space: { panned: true, moved: false, selected: false, menu: false },
      shift: { panned: false, moved: false, selected: true, menu: false },
      menu: { panned: false, moved: false, selected: true, menu: true },
    });
  });

  it("keeps a dropped page in place and ends a drag when the window loses focus", async () => {
    const r = await browser.run(async () => {
      const tabs = [await addPage("One", "#fdd"), await addPage("Two", "#dfd"), await addPage("Three", "#ddf")];
      app.render();
      const ids = tabs.map(t => app.tabs.idOf(t));
      const cards = ids.map(id => app.model.cards.get(id));
      cards.forEach((c, i) => Object.assign(c, { x: 40000 + i * (c.w + 80), y: 40000 }));
      const note = app.notes.get(app.notes.create({ point: { x: 0, y: 0 }, text: "rider" }));
      app.notes.activate(null);
      Object.assign(note, { x: cards[1].x + 300, y: cards[1].y + 200 });
      const spot = { x: note.x - cards[1].x, y: note.y - cards[1].y };
      app.render();
      const grab = async () => {
        await app.camera.focus(ids[0], 0.5);
        await frames();
        const title = app.cards.get(ids[0]).head.querySelector(".cv-title");
        mouse(title, "mousedown", 4, 8);
        return at(title, 4, 8);
      };
      const send = (type, x, y) => window.synthesizeMouseEvent(type, x, y, { button: 0, buttons: type === "mouseup" ? 0 : 1, clickCount: 1 }, { isDOMEventSynthesized: true });
      const [x, y] = await grab();
      send("mousemove", x + 60, y + 10);
      send("mousemove", x + 150, y + 10);
      await frames();
      const held = { x: cards[0].x, y: cards[0].y };
      send("mouseup", x + 150, y + 10);
      await sleep(400);
      const apart = cards.every((a, i) => cards.slice(i + 1).every(b => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));
      const stays = held.x === cards[0].x && held.y === cards[0].y;
      const rides = cards[1].x !== 40000 + cards[1].w + 80 && Math.hypot(note.x - cards[1].x - spot.x, note.y - cards[1].y - spot.y) < 1;
      app.commands.undo();
      const undone = cards[1].x === 40000 + cards[1].w + 80;
      const [ax, ay] = await grab();
      const edge = gBrowser.tabbox.getBoundingClientRect().right - 3;
      send("mousemove", ax + 60, ay);
      send("mousemove", edge, ay);
      await sleep(150);
      const running = app.steady;
      const other = window.openDialog("about:blank", "_blank", "chrome,width=200,height=200");
      await waitFor(() => !document.querySelector(".cv-dragging"), "drag ends on focus loss");
      const from = app.model.camera.x;
      await sleep(200);
      const still = app.model.camera.x === from && !app.steady;
      other.close();
      window.focus();
      send("mouseup", edge, ay);
      app.notes.erase([note.id]);
      app.history.clear();
      return { apart, stays, rides, undone, running, still };
    });
    assert.deepEqual(r, { apart: true, stays: true, rides: true, undone: true, running: true, still: true });
  });

  it("moves, resizes and saves a page", async () => {
    const r = await browser.run(async () => {
      const { SessionStore } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStore.sys.mjs");
      const tab = await addPage("Drag", "#ffd");
      app.render();
      const id = app.tabs.idOf(tab);
      const card = app.model.cards.get(id);
      await app.camera.focus(id);
      app.camera.set({ k: 0.6, x: 60 - card.x * 0.6, y: 60 - card.y * 0.6 });
      await frames();
      const before = { ...card };
      const drag = (el, dx, dy) => {
        mouse(el, "mousedown", 8, 8);
        const [x, y] = at(el, 8, 8);
        window.synthesizeMouseEvent("mousemove", x + dx, y + dy, { buttons: 1 }, { isDOMEventSynthesized: true });
        window.synthesizeMouseEvent("mouseup", x + dx, y + dy, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: true });
      };
      drag(app.cards.get(id).head.querySelector(".cv-title"), 90, 45);
      await frames();
      drag(app.cards.get(id).size, -60, -40);
      const now = app.model.cards.get(id);
      const stored = JSON.parse(SessionStore.getCustomTabValue(tab, "canvasfox"));
      return { moved: now.x > before.x, narrower: now.w < before.w, saved: Math.abs(stored.x - now.x) < 0.01 };
    });
    assert.deepEqual(r, { moved: true, narrower: true, saved: true });
  });

  it("applies settings live", async () => {
    await browser.run(async () => {
      Services.prefs.setIntPref("canvasfox.zoom", 90);
      await waitFor(() => app.model.camera.k === 0.9, "page zoom applied");
      app.commands.settings();
      app.stage.panel.el.querySelector(`[data-set="toolbar"][data-value='"hide"']`).click();
      await waitFor(() => gBrowser.tabbox.classList.contains("cv-tuck"), "toolbar tucked");
      app.commands.settings();
      Services.prefs.clearUserPref("canvasfox.toolbar");
      Services.prefs.clearUserPref("canvasfox.zoom");
      await waitFor(() => app.settings.zoom === 85, "zoom restored");
    });
  });

  it("moves to the tab that opens after closing the last one", async () => {
    await browser.run(async () => {
      for (const close of ["card", "keys"]) {
        app.camera.set({ k: 0.3, x: -900, y: -900 });
        const old = gBrowser.selectedTab;
        if (close === "card") {
          app.commands.deleteItems([app.tabs.idOf(old)]);
        } else {
          BrowserCommands.closeTabOrWindow();
        }
        await waitFor(() => gBrowser.tabs.length === 1 && gBrowser.selectedTab !== old, `new tab after ${close}`);
        await waitFor(() => app.model.camera.k === 0.85 && app.camera.comfortable(app.tabs.selectedId()), `focused after ${close}`);
      }
    });
  });

  it("hides the tab bar by default, with auto and show as settings", async () => {
    const r = await browser.run(async () => {
      const shown = () => !!gBrowser.selectedTab.checkVisibility({ visibilityProperty: true });
      const mode = async value => {
        Services.prefs.setStringPref("canvasfox.tabs", value);
        await waitFor(() => app.settings.tabs === value, value);
        await sleep(600);
      };
      const hidden = shown();
      await mode("show");
      app.camera.zoom(0.2 / app.model.camera.k);
      await sleep(400);
      const zoomedShow = shown();
      await mode("auto");
      const zoomedAuto = shown();
      await app.camera.focus(app.tabs.selectedId());
      await sleep(400);
      const nearAuto = shown();
      await mode("hide");
      Services.prefs.clearUserPref("canvasfox.tabs");
      return { hidden, zoomedShow, zoomedAuto, nearAuto, again: shown() };
    });
    assert.deepEqual(r, { hidden: false, zoomedShow: true, zoomedAuto: false, nearAuto: true, again: false });
  });

  it("labels pages when zoomed out", async () => {
    const r = await browser.run(async () => {
      const label = () => getComputedStyle(document.querySelector(".cv-label")).display;
      const near = label();
      app.camera.zoom(0.2 / app.model.camera.k);
      await sleep(300);
      return [near, label()];
    });
    assert.deepEqual(r, ["none", "flex"]);
  });

  it("scrolls and lists many tabs of one page, and its close button closes them all", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      await waitFor(() => app.settings.pageTabs, "setting");
      const first = await addPage("Host", "#eff");
      app.render();
      const host = app.tabs.idOf(first);
      await app.camera.focus(host);
      for (let i = 0; i < 14; i++) {
        await addPage(`Child ${i}`, "#fee", first);
        app.render();
      }
      await frames();
      const head = app.cards.get(app.tabs.selectedId()).head;
      const strip = head.querySelector(".cv-tabs");
      const all = head.querySelector(".cv-all");
      await waitFor(() => !all.hidden, "overflow");
      const count = app.list.length;
      const camera = JSON.stringify(app.model.camera);
      const icon = getComputedStyle(head.querySelector(".cv-add")).backgroundImage.includes("newtab.svg");
      strip.scrollLeft = 0;
      wheel(strip, 200);
      await frames();
      const scrolled = [strip.scrollLeft > 0, JSON.stringify(app.model.camera) === camera];
      click(all);
      await waitFor(() => document.getElementById("canvasfox-menu"), "menu");
      const listed = document.querySelectorAll("#canvasfox-menu menuitem").length;
      document.getElementById("canvasfox-menu").hidePopup();
      click(head.querySelector(".cv-close"));
      await frames();
      const closed = [app.list.length, app.model.under.size];
      await waitFor(() => document.querySelector(".cv-toast button"), "toast");
      return { count, listed, scrolled, closed, icon };
    });
    assert.deepEqual(r, { count: 16, listed: 15, scrolled: [true, true], closed: [1, 0], icon: true });
  });

  it("keeps tabs inside one page when that is on", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      await waitFor(() => app.settings.pageTabs, "setting");
      const first = await addPage("Host", "#eff");
      app.render();
      const host = app.tabs.idOf(first);
      await app.camera.focus(host);
      const child = await addPage("Child", "#fee", first);
      app.render();
      const id = app.tabs.idOf(child);
      const count = () => [app.cards.size, app.model.under.size];
      const joined = count();
      const camera = JSON.stringify(app.model.camera);
      app.cards.get(host).head.querySelector(`[data-tab="${id}"]`).click();
      await frames();
      const switched = [gBrowser.selectedTab === child, app.model.cards.has(id), app.model.under.has(host), JSON.stringify(app.model.camera) === camera];
      app.cards.get(id).head.querySelector(".cv-add").click();
      await frames();
      const added = count();
      const strip = () => app.cards.get(app.tabs.selectedId()).head;
      strip().classList.add("cv-small");
      const smallAdd = getComputedStyle(strip().querySelector(".cv-add")).display;
      strip().classList.remove("cv-small");
      const shut = tab => strip().querySelector(`[data-tab="${tab}"] .cv-tab-shut`).click();
      shut(app.tabs.selectedId());
      await frames();
      const gap = strip().querySelector(".cv-add").getBoundingClientRect().left - [...strip().querySelectorAll(".cv-tab")].at(-1).getBoundingClientRect().right;
      const closed = [...count(), gap < 12, [host, id].includes(app.tabs.selectedId()), JSON.stringify(app.model.camera) === camera];
      const kept = app.tabs.selectedId();
      shut([host, id].find(i => i !== kept));
      await frames();
      const last = [...count(), app.tabs.selectedId() === kept, strip().classList.contains("cv-stacked")];
      await addPage("Again", "#fff", app.tabs.get(kept));
      app.render();
      Services.prefs.setBoolPref("canvasfox.pageTabs", false);
      await waitFor(() => !app.model.under.size, "spread");
      return { joined, switched, added, smallAdd, closed, last, apart: count() };
    });
    assert.deepEqual(r, { joined: [2, 1], switched: [true, true, true, true], added: [2, 2], smallAdd: "none", closed: [2, 1, true, true, true], last: [2, 0, true, false], apart: [3, 0] });
  });

  it("stays light until a drag is released, even while the pointer rests", async () => {
    const r = await browser.run(async () => {
      app.camera.zoom(0.3 / app.model.camera.k);
      await sleep(400);
      const { under } = app.stage;
      mouse(under, "mousedown", 40, 120);
      for (let i = 1; i <= 8; i++) {
        mouse(under, "mousemove", 40 + i * 12, 120);
        await frames();
      }
      await sleep(600);
      const held = app.moving;
      mouse(under, "mouseup", 136, 120);
      await waitFor(() => !app.moving, "released");
      return held;
    });
    assert.equal(r, true);
  });

  it("keeps pages as they are while the camera moves, and lays out once per frame", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Far", "#eff");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      await sleep(300);
      const other = app.tabs.idOf(gBrowser.tabs[0]);
      const { x, y, k } = app.model.camera;
      const own = app.layout;
      let count = 0;
      app.layout = () => (count++, own());
      for (let i = 0; i < 5; i++) {
        app.camera.move({ k, x: x + i, y });
      }
      await frames();
      const batched = count;
      app.layout = own;
      for (let i = 1; i <= 8; i++) {
        app.camera.move({ k: k - i * 0.05, x: x + i * 20, y });
        await frames();
      }
      const during = [app.moving, app.live.has(other), Math.round(tab.linkedBrowser.fullZoom * 100)];
      await app.camera.overview();
      await waitFor(() => !app.moving && app.live.has(other), "settled");
      return { batched, during };
    });
    assert.deepEqual(r, { batched: 1, during: [true, false, 100] });
  });

  it("draws a resting page at real size, without scaling it", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Flat", "#eff");
      app.render();
      await app.camera.focus(app.tabs.idOf(tab));
      await frames();
      const panel = document.getElementById(tab.linkedPanel);
      const seen = () => [panel.style.transform.includes("scale"), Math.round(tab.linkedBrowser.fullZoom * 100), Math.round(app.panels.zoomOf(tab) * 100)];
      const resting = seen();
      app.camera.set({ ...app.model.camera, k: 0.7 });
      await frames();
      return [resting, seen()];
    });
    assert.deepEqual(r, [[false, 100, 118], [true, 100, 118]]);
  });

  it("zooms each page to make up for the canvas, with its own controls", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Zoom", "#eff");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      await frames();
      const z = () => Math.round(app.panels.zoomOf(tab) * 100);
      const button = step => app.cards.get(id).head.querySelector(`[data-zoom="${step}"]`);
      const beside = button(0).parentElement.previousElementSibling.className;
      const auto = z();
      tab.linkedBrowser.loadURI(Services.io.newURI("data:text/html,<title>Next</title>next"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => tab.label === "Next", "navigated");
      await sleep(300);
      const navigated = z();
      app.commands.actual();
      await frames();
      const full = z();
      app.commands.actual();
      button(1).click();
      await frames();
      const bigger = [z(), button(0).textContent];
      button(0).click();
      await frames();
      return { beside, auto, navigated, full, bigger, reset: z(), others: Math.round(app.panels.zoomOf(gBrowser.tabs[0]) * 100) };
    });
    assert.deepEqual(r, { beside: "cv-add", auto: 118, navigated: 118, full: 100, bigger: [125, "125%"], reset: 118, others: 118 });
  });

  it("zooms only the page with Firefox's shortcuts and ctrl+shift+wheel", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Text", "#eff");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      await frames();
      const camera = JSON.stringify(app.model.camera);
      const z = () => Math.round(app.panels.zoomOf(tab) * 100);
      const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
      const press = async key => {
        tip.beginInputTransactionForTests(window);
        const ctrl = new KeyboardEvent("", { key: AppConstants.platform === "macosx" ? "Meta" : "Control" });
        const event = new KeyboardEvent("", { key });
        tip.keydown(ctrl);
        tip.keydown(event);
        tip.keyup(event);
        tip.keyup(ctrl);
        await sleep(80);
        return z();
      };
      const turn = async (el, delta) => {
        const u = window.windowUtils;
        u.sendWheelEvent(...at(el), 0, delta, 0, 0, u.MODIFIER_CONTROL | u.MODIFIER_SHIFT, 0, Math.sign(delta), 0);
        await sleep(80);
        return z();
      };
      const steps = [z()];
      for (const el of [tab.linkedBrowser, app.stage.under]) {
        el.focus();
        steps.push(await press("+"), await press("-"), await press("0"));
      }
      steps.push(await turn(panelOf(tab), -120), await turn(panelOf(tab), 120), await press("0"));
      const still = JSON.stringify(app.model.camera) === camera;
      await app.camera.overview();
      const wide = app.model.camera.k;
      const before = app.model.cards.get(id).zoom;
      await turn(app.cards.get(id).shield, -120);
      return { steps, still, far: app.model.camera.k === wide && !before && app.model.cards.get(id).zoom > 1 };
    });
    assert.deepEqual(r, { steps: [118, 125, 110, 118, 125, 110, 118, 125, 110, 118], still: true, far: true });
  });

  it("closes every tab but pinned ones from the bin, asking first when there are several", async () => {
    const r = await browser.run(async () => {
      await addPage("A", "#fdd");
      const kept = await addPage("B", "#dfd");
      app.render();
      gBrowser.pinTab(kept);
      const button = app.stage.hud.el.querySelector('[data-cmd="closeTabs"]');
      const beside = [...app.stage.hud.el.querySelectorAll("button")].filter(b => b.checkVisibility()).at(-2) === button;
      const before = gBrowser.tabs.length;
      button.click();
      const asked = [button.textContent === `Are you sure? Close ${before - 1} tabs`, gBrowser.tabs.length === before];
      button.click();
      const quiet = button.textContent;
      const pinned = gBrowser.tabs.length === 1 && gBrowser.tabs[0] === kept;
      gBrowser.unpinTab(kept);
      await addPage("C", "#ddf");
      app.render();
      Services.prefs.setBoolPref("canvasfox.askClose", false);
      await waitFor(() => !app.settings.askClose, "asking off");
      button.click();
      Services.prefs.clearUserPref("canvasfox.askClose");
      return { beside, asked, quiet, pinned, tabs: gBrowser.tabs.length, cards: app.cards.size };
    });
    assert.deepEqual(r, { beside: true, asked: [true, true], quiet: "Close all", pinned: true, tabs: 1, cards: 1 });
  });

  it("types, paints, undoes and saves a note", async () => {
    const r = await browser.run(async () => {
      app.commands.newNote();
      const id = app.notes.active;
      await frames();
      const view = app.notes.view(id);
      const bar = name => document.querySelector(`.cv-paintbar ${name}`);
      bar('[data-tool="pen"]').click();
      mouse(view.ink, "mousedown", 40, 40);
      mouse(view.ink, "mousemove", 120, 90);
      mouse(view.ink, "mouseup", 120, 90);
      const drawn = app.notes.get(id).strokes.length;
      const pixel = () => view.ink.getContext("2d").getImageData(0, 0, view.ink.width, view.ink.height).data.some(v => v > 0);
      const painted = pixel();
      bar('[data-act="undo"]').click();
      const undone = [app.notes.get(id).strokes.length, pixel()];
      bar('[data-act="redo"]').click();
      bar('[data-tool="text"]').click();
      view.text.value = "remember this";
      view.text.dispatchEvent(new Event("input", { bubbles: true }));
      const path = await app.paint.act("act", "save");
      const size = (await IOUtils.stat(path)).size;
      await IOUtils.remove(path);
      view.el.querySelector(".cv-note-delete").click();
      const gone = !app.notes.get(id);
      app.stage.toast.el.querySelector("button").click();
      const kept = gone && !!app.notes.get(id);
      return { drawn, painted, undone, redone: app.notes.get(id).strokes.length, text: app.notes.get(id).text, saved: size > 1000, kept };
    });
    assert.deepEqual(r, { drawn: 1, painted: true, undone: [0, false], redone: 1, text: "remember this", saved: true, kept: true });
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const [note] = app.notes.all();
      const result = [app.notes.all().length, note.text, note.strokes.length];
      app.notes.erase([note.id]);
      return [...result, app.notes.all().length];
    });
    assert.deepEqual(after, [1, "remember this", 1, 0]);
  });

  it("deletes notes with the mouse, the bar and the Delete key", async () => {
    const r = await browser.run(async () => {
      const count = () => app.notes.all().length;
      const make = async () => {
        app.commands.newNote();
        await frames();
        return app.notes.view(app.notes.active);
      };
      let view = await make();
      mouse(view.el.querySelector(".cv-note-delete"), "mousedown", 12, 12);
      mouse(view.el.querySelector(".cv-note-delete"), "mouseup", 12, 12);
      await frames();
      const byMouse = count();
      await make();
      document.querySelector('.cv-paintbar [data-act="delete"]').click();
      const byBar = count();
      view = await make();
      view.el.focus();
      view.el.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
      const byKey = count();
      view = await make();
      await app.commands.overview();
      app.camera.set({ ...app.model.camera, k: 0.3 });
      await frames();
      const far = getComputedStyle(view.el.querySelector(".cv-note-delete")).pointerEvents;
      app.notes.erase([app.notes.all()[0].id]);
      return { byMouse, byBar, byKey, far, left: count() };
    });
    assert.deepEqual(r, { byMouse: 0, byBar: 0, byKey: 0, far: "auto", left: 0 });
  });

  it("keeps the zoom icons while hovered", async () => {
    const [stroke, display, width] = await browser.run(async () => {
      const button = document.querySelector('[data-cmd="zoomIn"]');
      InspectorUtils.addPseudoClassLock(button, ":hover");
      const { stroke, display, width } = getComputedStyle(button.querySelector(".cv-glyph"));
      const value = [stroke, display, width];
      InspectorUtils.removePseudoClassLock(button, ":hover");
      return value;
    });
    assert.match(stroke, /^rgb\(/);
    assert.deepEqual([display, width], ["block", "16px"]);
  });

  it("shows the toolbar in pieces and keeps hidden buttons in the more menu", async () => {
    const r = await browser.run(async () => {
      const { hud } = app.stage;
      const seen = () => [...hud.el.querySelectorAll("button")].filter(b => b.getBoundingClientRect().width).map(b => b.dataset.cmd).join();
      const named = () => [...hud.el.querySelectorAll(".cv-name")].filter(n => n.getBoundingClientRect().width).map(n => n.textContent).join();
      const set = async (key, value) => {
        Services.prefs.setStringPref(`canvasfox.${key}`, value);
        await waitFor(() => app.settings[key] === value, key);
      };
      const menu = async () => {
        app.commands.more();
        const popup = document.getElementById("canvasfox-menu");
        await waitFor(() => popup.state === "open", "menu open");
        const labels = [...popup.children].filter(i => i.localName !== "menuseparator").map(i => i.getAttribute("label"));
        popup.hidePopup();
        await waitFor(() => !document.getElementById("canvasfox-menu"), "menu closed");
        return labels;
      };
      app.model.selection.clear();
      app.render();
      const beside = hud.button("tidy").previousElementSibling.dataset.cmd;
      const out = { beside, first: seen(), names: named(), menu: await menu() };
      app.commands.settings();
      app.stage.panel.el.querySelector('[data-part="toolbarHidden"][data-value="zoom"]').click();
      await waitFor(() => app.settings.toolbarHidden === "zoom", "zoom hidden");
      app.commands.settings();
      out.noZoom = seen();
      out.more = await menu();
      await set("toolbarHidden", "");
      out.all = seen().endsWith("help,settings,closeTabs,more") && !hud.button("more").hidden;
      await set("toolbarLabels", "icons");
      out.icons = named();
      await set("toolbarLabels", "all");
      await set("toolbarSize", "large");
      out.tall = hud.el.offsetHeight;
      out.tight = [500, 1400].map(width => {
        app.stage.over.style.width = `${width}px`;
        app.stage.refit();
        const fits = hud.el.offsetWidth <= width - 16;
        const tight = hud.el.classList.contains("cv-tight");
        app.stage.over.style.width = "";
        return [fits, tight];
      });
      app.stage.refit();
      ["Hidden", "Labels", "Size"].forEach(key => Services.prefs.clearUserPref(`canvasfox.toolbar${key}`));
      await waitFor(() => app.settings.toolbarSize === "medium", "back to normal");
      return out;
    });
    assert.deepEqual(r, {
      beside: "overview",
      first: "newTab,newNote,draw,overview,tidy,zoomOut,actual,zoomIn,find,help,settings,closeTabs,more",
      names: "New,Note,Draw,85%",
      menu: ["About Canvasfox", "Customize toolbar", "Load all pages", "Clear notes and drawings"],
      noZoom: "newTab,newNote,draw,overview,tidy,find,help,settings,closeTabs,more",
      more: ["About Canvasfox", "Customize toolbar", "Zoom out", "Page zoom or full size", "Zoom in", "Load all pages", "Clear notes and drawings"],
      all: true,
      icons: "85%",
      tall: 48,
      tight: [[true, true], [true, false]],
    });
  });

  it("clears notes and drawings in view or everywhere, and undoes it", async () => {
    const r = await browser.run(async () => {
      app.commands.clearNotes(false);
      app.camera.set({ x: 0, y: 0, k: 1 });
      const draw = points => {
        app.ink.begin("sheet", ...points[0], 0.5);
        points.slice(1).forEach(p => app.ink.extend(...p, 0.5));
        app.ink.end();
      };
      app.paint.act("tool", "pen");
      const near = app.notes.create({ point: { x: 300, y: 200 }, text: "near" });
      const far = app.notes.create({ point: { x: 9000, y: 200 }, text: "far" });
      app.notes.activate(null);
      draw([[100, 400], [200, 420]]);
      draw([[9000, 400], [9100, 420]]);
      draw([[-300, 200], [-300, 9000], [200, 9000]]);
      app.camera.set({ x: 0, y: 0, k: 1 });
      app.render();
      const pages = gBrowser.tabs.length;
      const state = () => [app.notes.all().map(n => n.text).sort().join(), app.notes.strokes().length];
      const counts = [app.commands.clearable(true).length, app.commands.clearable(false).length];
      const item = app.menu.itemsFor(app.stage.under, { x: 5, y: 5 }).find(i => i?.[0] === "Clear notes and drawings");
      const labels = item[1].map(i => i[0]);
      const before = state();
      item[1][0][1]();
      const seen = state();
      app.commands.undo();
      const undone = state();
      item[1][1][1]();
      const every = state();
      app.commands.undo();
      const again = state();
      app.commands.clearNotes(false);
      const off = app.menu.itemsFor(app.stage.under, { x: 5, y: 5 }).find(i => i?.[0] === "Clear notes and drawings")[2];
      return { counts, labels, before, seen, undone, every, again, off, pages: gBrowser.tabs.length === pages, ids: near !== far };
    });
    assert.deepEqual(r, {
      counts: [2, 5],
      labels: ["Only in view (2)", "Everywhere (5)"],
      before: ["far,near", 3],
      seen: ["far", 2],
      undone: ["far,near", 3],
      every: ["", 0],
      again: ["far,near", 3],
      off: true,
      pages: true,
      ids: true,
    });
  });

  it("goes through the pages from the toolbar", async () => {
    const r = await browser.run(async () => {
      const { hud } = app.stage;
      const text = () => hud.button("pageList").textContent;
      const alone = hud.button("nextPage").hidden && !hud.button("nextPage").getBoundingClientRect().width;
      await addPage("One", "#fdd");
      await addPage("Two", "#dfd");
      app.render();
      gBrowser.selectedTab = gBrowser.tabs[0];
      await app.camera.focus(app.tabs.selectedId(), 0.85);
      app.render();
      const seen = [text()];
      const press = async name => {
        hud.button(name).click();
        await waitFor(() => app.camera.comfortable(app.tabs.selectedId()) && app.model.camera.k === 0.85, name);
        app.render();
        seen.push(`${gBrowser.selectedTab.label} ${text()}`);
      };
      await press("nextPage");
      await press("nextPage");
      await press("nextPage");
      await press("previousPage");
      hud.button("pageList").click();
      const popup = document.getElementById("canvasfox-menu");
      await waitFor(() => popup.state === "open", "list open");
      const list = [...popup.children].map(i => i.getAttribute("label") + (i.getAttribute("default") ? "*" : ""));
      popup.activateItem(popup.children[1]);
      await waitFor(() => gBrowser.selectedTab.label === "One" && !document.getElementById("canvasfox-menu"), "picked");
      return { alone, seen, list: list.slice(1), tip: hud.button("nextPage").title };
    });
    assert.equal(r.seen[3].endsWith(" 1 / 3"), true);
    r.seen.splice(3, 1);
    assert.deepEqual(r, { alone: true, seen: ["1 / 3", "One 2 / 3", "Two 3 / 3", "Two 3 / 3"], list: ["One", "Two*"], tip: "Next page (Ctrl+PageDown)" });
  });

  it("follows an arrow to the other page and back", async () => {
    const r = await browser.run(async () => {
      const parent = await addPage("Parent", "#fdd");
      const child = await addPage("Child", "#dfd");
      app.render();
      const card = tab => app.model.cards.get(app.tabs.idOf(tab));
      card(child).from = card(parent).uid;
      Object.assign(card(child), { x: card(parent).x + card(parent).w + 120, y: card(parent).y, via: "the link" });
      gBrowser.selectedTab = parent;
      const click = async () => {
        await app.camera.focus(app.tabs.selectedId(), 0.85);
        await frames();
        app.render();
        const edge = [...app.stage.links.el.querySelectorAll(".cv-edge[data-to]")].find(e => e.dataset.to === String(app.tabs.idOf(child)));
        const line = edge.querySelector(".cv-hit");
        const origin = app.stage.links.el.getBoundingClientRect();
        const spot = line.getPointAtLength(line.getTotalLength() * (gBrowser.selectedTab === parent ? 0.2 : 0.8));
        const at = [origin.x + spot.x, origin.y + spot.y];
        const hit = document.elementFromPoint(...at) === line;
        const tip = edge.dataset.tip;
        const before = gBrowser.selectedTab;
        for (const type of ["mousedown", "mouseup"]) {
          window.synthesizeMouseEvent(type, ...at, { button: 0, clickCount: 1, buttons: type === "mouseup" ? 0 : 1 }, { isDOMEventSynthesized: true });
        }
        await waitFor(() => gBrowser.selectedTab !== before, "followed");
        return [hit, tip, gBrowser.selectedTab.label];
      };
      const seen = [await click(), await click()];
      app.camera.overview();
      await frames();
      app.render();
      const tags = () => [...app.stage.links.tags.children].filter(t => !t.hidden).map(t => t.textContent);
      const named = tags().includes("the link");
      gBrowser.removeTab(child);
      gBrowser.removeTab(parent);
      return { seen, named };
    });
    assert.deepEqual(r, { seen: [[true, "Child \u2192", "Child"], [true, "\u2190 Parent", "Parent"]], named: false });
  });

  it("closes the toolbar menus on a second click", async () => {
    const r = await browser.run(async () => {
      const popup = () => document.getElementById("canvasfox-menu");
      const out = [];
      for (const id of ["more", "pageList"]) {
        const el = app.stage.hud.button(id);
        const press = () => {
          el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
          el.click();
        };
        const open = step => waitFor(() => popup()?.state === "open", `${id} open ${step}`);
        const gone = () => waitFor(() => !popup(), `${id} closed`);
        const later = () => new Promise(done => setTimeout(done, 150));
        await later();
        press();
        await open(1);
        press();
        await gone();
        press();
        await open(2);
        popup().hidePopup();
        press();
        await gone();
        await later();
        press();
        await open(3);
        popup().hidePopup();
        await gone();
        out.push(id);
      }
      return out;
    });
    assert.deepEqual(r, ["more", "pageList"]);
  });

  it("keeps page titles clear of a toolbar at the top", async () => {
    const r = await browser.run(async () => {
      const id = app.tabs.selectedId();
      await app.camera.focus(id, 0.85);
      Services.prefs.setStringPref("canvasfox.toolbarPlace", "top");
      await waitFor(() => app.settings.toolbarPlace === "top", "moved");
      await app.camera.focus(id, 0.85);
      await sleep(250);
      const box = el => el.getBoundingClientRect();
      const bar = box(app.stage.hud.el);
      const head = box(app.cards.get(id).head ?? document.querySelector(`.cv-head[data-id="${id}"]`));
      const view = box(app.stage.host);
      const clear = head.top >= bar.bottom && bar.top - view.top < 12;
      await app.commands.actual();
      await waitFor(() => app.model.camera.k === 1, "full size");
      const flush = Math.abs(box(panelOf(gBrowser.selectedTab)).top - view.top) < 1.5;
      await app.commands.zoomOut();
      const back = app.model.camera.k === 0.85 && box(document.querySelector(`.cv-head[data-id="${id}"]`)).top >= bar.bottom;
      app.commands.settings();
      await frames();
      const under = box(app.stage.panel.el).top > bar.bottom;
      app.commands.settings();
      Services.prefs.clearUserPref("canvasfox.toolbarPlace");
      await waitFor(() => app.settings.toolbarPlace === "bottom", "moved back");
      return { clear, flush, back, under };
    });
    assert.deepEqual(r, { clear: true, flush: true, back: true, under: true });
  });

  it("keeps the toolbar out while drawing", async () => {
    const r = await browser.run(async () => {
      const tucked = () => getComputedStyle(app.stage.hud.el, "::after").height === "14px";
      await app.camera.focus(app.tabs.selectedId(), 1);
      const before = tucked();
      app.commands.draw();
      const drawing = tucked();
      app.commands.draw();
      return [before, drawing, tucked()];
    });
    assert.deepEqual(r, [true, false, true]);
  });

  it("adds no button to the Firefox toolbar", async () => {
    assert.equal(await browser.run(() => !!document.getElementById("canvasfox-button")), false);
  });

  it("pans with the right button while drawing and opens the menu with Shift", async () => {
    const r = await browser.run(async () => {
      await app.commands.overview();
      const under = document.getElementById("canvasfox");
      const open = app.menu.open;
      let menus = 0;
      app.menu.open = () => menus++;
      const right = (type, x, y, modifiers = 0) =>
        window.synthesizeMouseEvent(type, ...at(under, x, y), { button: 2, buttons: type === "mousedown" || type === "mousemove" ? 2 : 0, clickCount: 1, modifiers }, { isDOMEventSynthesized: true });
      app.commands.draw();
      const start = { ...app.model.camera };
      const strokes = app.notes.strokes().length;
      right("mousedown", 12, 90);
      right("contextmenu", 12, 90);
      right("mousemove", 72, 130);
      right("mouseup", 72, 130);
      await frames();
      const panned = [app.model.camera.x - start.x, app.model.camera.y - start.y, app.notes.strokes().length - strokes, menus];
      right("mousedown", 12, 90, Ci.nsIDOMWindowUtils.MODIFIER_SHIFT);
      right("contextmenu", 12, 90, Ci.nsIDOMWindowUtils.MODIFIER_SHIFT);
      right("mouseup", 12, 90, Ci.nsIDOMWindowUtils.MODIFIER_SHIFT);
      const shifted = menus;
      app.commands.draw();
      right("contextmenu", 12, 90);
      app.menu.open = open;
      return { panned, shifted, plain: menus };
    });
    assert.deepEqual(r, { panned: [60, 40, 0, 0], shifted: 1, plain: 2 });
  });

  it("draws on the empty canvas and keeps it", async () => {
    const r = await browser.run(async () => {
      await app.commands.overview();
      const under = document.getElementById("canvasfox");
      const sheet = () => under.querySelector(".cv-sheet");
      const inked = () => sheet().getContext("2d").getImageData(0, 0, sheet().width, sheet().height).data.some(v => v > 0);
      const strokes = () => app.notes.strokes().length;
      const drag = (y = 90) => {
        mouse(under, "mousedown", 12, y);
        mouse(under, "mousemove", 60, y + 40);
        mouse(under, "mouseup", 60, y + 40);
      };
      const tabs = gBrowser.tabs.length;
      document.querySelector('[data-cmd="draw"]').click();
      const camera = JSON.stringify(app.model.camera);
      drag();
      await frames();
      const drawn = [strokes(), inked(), JSON.stringify(app.model.camera) === camera, gBrowser.tabs.length === tabs];
      document.querySelector('.cv-paintbar [data-act="undo"]').click();
      const undone = [strokes(), inked()];
      document.querySelector('.cv-paintbar [data-act="redo"]').click();
      app.commands.dismiss();
      const off = [app.paint.drawing, document.querySelector(".cv-paintbar").hidden];
      drag(300);
      return { drawn, undone, redone: strokes(), off, panned: JSON.stringify(app.model.camera) !== camera };
    });
    assert.deepEqual(r, { drawn: [1, true, true, true], undone: [0, false], redone: 1, off: [false, true], panned: true });
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const count = app.notes.strokes().length;
      app.paint.setDrawing(true);
      const [[x, y]] = app.notes.strokes()[0].points;
      app.camera.set({ k: 1, x: 200 - x, y: 200 - y });
      await app.paint.act("act", "clear");
      app.paint.setDrawing(false);
      return [count, app.notes.strokes().length];
    });
    assert.deepEqual(after, [1, 0]);
  });

  it("turns a rough stroke clean, and clears only what is in view", async () => {
    const r = await browser.run(async () => {
      await app.commands.overview();
      const under = document.getElementById("canvasfox");
      const neat = document.querySelector('.cv-paintbar [data-act="neat"]');
      const scribble = () => {
        mouse(under, "mousedown", 12, 90);
        [[20, 92], [30, 90], [42, 93], [55, 91], [70, 93], [90, 91]].forEach(([x, y]) => mouse(under, "mousemove", x, y));
        mouse(under, "mouseup", 90, 91);
        return app.notes.strokes().at(-1).points.length;
      };
      app.paint.setDrawing(true);
      await app.paint.act("tool", "pen");
      const rough = scribble();
      neat.click();
      await frames();
      const on = neat.getAttribute("aria-pressed");
      const clean = scribble();
      const { camera } = app.model;
      const [first] = app.notes.strokes();
      app.notes.setStrokes([...app.notes.strokes(), { ...first, id: "ink-away", points: first.points.map(([x, y, p]) => [x + 9000 / camera.k, y, p]) }]);
      await app.paint.act("act", "clear");
      const left = app.notes.strokes().map(s => s.id);
      app.history.undo();
      const back = app.notes.strokes().length;
      app.notes.setStrokes([]);
      neat.click();
      await frames();
      app.paint.setDrawing(false);
      return { rough: rough > 2, on, clean, left, back, off: neat.getAttribute("aria-pressed") };
    });
    assert.deepEqual(r, { rough: true, on: "true", clean: 2, left: ["ink-away"], back: 3, off: "false" });
  });

  it("connects typing, colours and brushes", async () => {
    const r = await browser.run(async () => {
      app.commands.newNote();
      const id = app.notes.active;
      await frames();
      const view = app.notes.view(id);
      const bar = name => document.querySelector(`.cv-paintbar ${name}`);
      const key = (target, k, extra) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, ...extra }));
      const brush = () => app.paint.brush;
      const pressed = name => bar(name).getAttribute("aria-pressed");
      const out = {};
      out.starts = [brush().name, document.activeElement === view.text, bar('[data-act="undo"]').disabled];
      mouse(bar('[data-ink="#e5484d"]'), "mousedown", 8, 8);
      mouse(bar('[data-ink="#e5484d"]'), "mouseup", 8, 8);
      out.textColor = [brush().name, app.notes.get(id).color, view.text.style.color, document.activeElement === view.text];
      view.text.focus();
      document.execCommand("insertText", false, "hello");
      bar('[data-act="undo"]').click();
      out.undoTyping = [app.notes.get(id).text, view.text.value];
      document.execCommand("insertText", false, "line\n".repeat(30));
      out.grows = app.notes.get(id).h > 360 && view.text.scrollHeight <= view.text.clientHeight + 1;
      bar('[data-size="8"]').click();
      out.sizePicksBrush = [brush().name, pressed('[data-size="8"]'), document.activeElement === view.el, pressed('[data-ink="#1d1d1f"]')];
      key(view.el, "h");
      out.marker = [brush().name, pressed('[data-ink="#ffc53d"]')];
      key(view.el, "e");
      bar('[data-ink="#0a84ff"]').click();
      out.inkFromEraser = [brush().name, pressed('[data-ink="#0a84ff"]'), app.notes.get(id).color];
      key(view.el, "]");
      out.bigger = brush().pen.size;
      key(view.el, "l");
      app.ink.begin(id, 10, 10, 0.5);
      app.ink.extend(110, 14, 0.5, true);
      app.ink.end();
      out.snapped = app.notes.get(id).strokes.at(-1).points.at(-1).slice(0, 2);
      key(view.el, "z", { ctrlKey: true });
      out.undoStroke = [app.notes.get(id).strokes.length, bar('[data-act="redo"]').disabled, bar('[data-act="clear"]').disabled];
      bar('[data-tool="text"]').click();
      out.backToText = [document.activeElement === view.text, pressed('[data-ink="#e5484d"]'), pressed('[data-size="8"]')];
      app.paint.setDrawing(true);
      out.sheet = [app.notes.active, brush().name, bar('[data-tool="text"]').getBoundingClientRect().width > 0];
      app.paint.setDrawing(false);
      out.saved = JSON.parse(Services.prefs.getStringPref("canvasfox_brush")).pen;
      app.notes.erase([id]);
      return out;
    });
    assert.deepEqual(r, {
      starts: ["text", true, false],
      textColor: ["text", "#e5484d", "rgb(229, 72, 77)", true],
      undoTyping: ["", ""],
      grows: true,
      sizePicksBrush: ["pen", "true", true, "true"],
      marker: ["marker", "true"],
      inkFromEraser: ["pen", "true", "#e5484d"],
      bigger: 16,
      snapped: [110.1, 10],
      undoStroke: [0, false, true],
      backToText: [true, "true", "false"],
      sheet: [null, "pen", true],
      saved: { ink: "#0a84ff", size: 16 },
    });
  });

  it("moves left and right with alt+wheel, over pages too", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Side", "#eef");
      app.render();
      await app.camera.focus(app.tabs.idOf(tab));
      await frames();
      const before = { ...app.model.camera };
      window.windowUtils.sendWheelEvent(...at(tab.linkedBrowser), 0, 120, 0, 0, window.windowUtils.MODIFIER_ALT, 0, 1, 0);
      await waitFor(() => app.model.camera.x !== before.x, "canvas moves sideways");
      const { x, y, k } = app.model.camera;
      return [x < before.x, y === before.y, k === before.k, tab.label];
    });
    assert.deepEqual(r, [true, true, true, "Side"]);
  });

  it("closes tabs inside a page one by one with ctrl+w, then the page", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      const other = await addPage("Other", "#fff");
      app.render();
      const host = await addPage("Host", "#eff");
      app.render();
      const mates = [host, await addPage("Two", "#fee", host), await addPage("Three", "#efe", host)];
      app.render();
      gBrowser.moveTabToEnd(other);
      await app.camera.focus(app.tabs.idOf(mates[1]));
      await frames();
      const camera = JSON.stringify(app.model.camera);
      const steps = [];
      for (let i = 0; i < 3; i++) {
        document.getElementById("cmd_close").doCommand();
        await sleep(250);
        steps.push([app.model.cards.size, app.model.under.size, gBrowser.selectedTab.label, JSON.stringify(app.model.camera) === camera]);
      }
      return steps.map((s, i) => (i < 2 ? s : s.slice(0, 2)));
    });
    assert.deepEqual(r, [[3, 1, "Three", true], [3, 0, "Host", true], [2, 0]]);
  });

  it("opens a link dragged out of a page as its own page with an arrow", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      const html = '<title>Hub</title><a href="https://example.invalid/tide">Read the <b>tide</b> table</a>';
      const hub = gBrowser.addTab(`data:text/html,${encodeURIComponent(html)}`, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => hub.label === "Hub", "hub");
      gBrowser.selectedTab = hub;
      app.render();
      const drop = async drag => {
        if (drag) {
          hub.linkedBrowser.messageManager.loadFrameScript("data:,content.document.querySelector('b').dispatchEvent(new content.DragEvent('dragstart',{bubbles:true,composed:true}))", false);
          await sleep(300);
        }
        const dataTransfer = new DataTransfer();
        dataTransfer.setData("text/uri-list", "https://example.invalid/tide");
        const old = new Set(gBrowser.tabs);
        app.stage.under.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer, clientX: 300, clientY: 300 }));
        const tab = await waitFor(() => gBrowser.tabs.find(t => !old.has(t)), "dropped tab");
        app.render();
        const card = app.model.cards.get(app.tabs.idOf(tab));
        return [!!card && !card.stack, card?.from === app.stacks.card(app.tabs.idOf(hub)).uid, card?.via];
      };
      return [await drop(true), await drop(false)];
    });
    assert.deepEqual(r, [[true, true, "Read the tide table"], [true, false, null]]);
  });

  it("opens new-tab links as pages and links dropped on a title as tabs, unless set otherwise", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      Services.prefs.clearUserPref("canvasfox.linkTabs");
      await waitFor(() => app.settings.pageTabs && app.settings.linkTabs === "page", "defaults");
      const host = await addPage("Host", "#eff");
      app.render();
      const id = app.tabs.idOf(host);
      await app.camera.focus(id, 0.85);
      const child = await addPage("Child", "#fee", host);
      app.render();
      const own = app.model.cards.get(app.tabs.idOf(child));
      const out = { opened: [!!own, own?.from === app.stacks.card(id).uid, app.stacks.members(id).length] };
      const send = (type, target, kind) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.setData(kind, "https://example.invalid/" + Math.random());
        target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, clientX: 300, clientY: 300 }));
      };
      const head = () => app.cards.get(app.stacks.frontOf(id)).head;
      const lit = () => head().classList.contains("cv-target");
      send("dragover", head().querySelector(".cv-add"), "text/uri-list");
      out.lit = [lit()];
      send("dragover", app.stage.under, "text/uri-list");
      out.lit.push(lit());
      const drop = async () => {
        const count = gBrowser.tabs.length;
        send("drop", head().querySelector(".cv-add"), "text/uri-list");
        await waitFor(() => gBrowser.tabs.length > count, "link opened");
        app.render();
        return [app.stacks.members(id).length, app.stacks.members(id).includes(app.tabs.selectedId()), lit()];
      };
      out.tab = await drop();
      head().querySelector(".cv-add").click();
      await frames();
      out.plus = app.stacks.members(id).length;
      Services.prefs.setStringPref("canvasfox.dropLinks", "page");
      await waitFor(() => app.settings.dropLinks === "page", "drop as page");
      out.page = await drop();
      Services.prefs.clearUserPref("canvasfox.dropLinks");
      return out;
    });
    assert.deepEqual(r, { opened: [true, true, 1], lit: [true, false], tab: [2, true, false], plus: 3, page: [3, false, false] });
  });

  it("opens About from the more menu and ignores right clicks on buttons", async () => {
    const r = await browser.run(async () => {
      await addPage("A", "#eff");
      await addPage("B", "#fee");
      app.render();
      await app.camera.overview();
      const ids = [...app.model.cards.keys()];
      Object.assign(app.model.cards.get(ids.at(-1)), { x: 9000, y: 7000 });
      app.render();
      const places = () => JSON.stringify([...app.model.cards.values()].map(c => [c.x, c.y]));
      const before = places();
      const rightClick = async el => {
        const [x, y] = at(el);
        for (const [type, buttons] of [["mousedown", 2], ["contextmenu", 2], ["mouseup", 0]]) {
          window.synthesizeMouseEvent(type, x, y, { button: 2, buttons, clickCount: 1 }, { isDOMEventSynthesized: true });
        }
        await sleep(200);
      };
      await rightClick(app.stage.hud.button("tidy"));
      const menu = await waitFor(() => document.getElementById("canvasfox-menu"), "ways");
      const out = { still: places() === before, ways: menu.children.length > 3 };
      menu.hidePopup();
      const tabs = gBrowser.tabs.length;
      await rightClick(app.stage.hud.button("closeTabs"));
      await rightClick(app.stage.hud.button("newTab"));
      out.tabs = gBrowser.tabs.length === tabs;
      await app.about();
      const panel = app.stage.about.el;
      out.about = [app.stage.popup, /^Version \d/.test(panel.querySelector(".cv-about-version").textContent), panel.querySelectorAll("[data-url]").length];
      panel.querySelector("[data-url]").click();
      out.opened = [gBrowser.tabs.length - tabs, app.stage.popup];
      return out;
    });
    assert.deepEqual(r, { still: true, ways: true, tabs: true, about: ["about", true, 3], opened: [1, null] });
  });

  it("drags a tab out of a page and a page into another as a tab, and undoes both", async () => {
    const r = await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      const host = await addPage("Host", "#eff");
      app.render();
      const child = await addPage("Child", "#fee", host);
      app.render();
      const [a, b] = [app.tabs.idOf(host), app.tabs.idOf(child)];
      await app.camera.focus(a, 0.85);
      await frames();
      const shape = () => [app.model.cards.has(a), app.model.cards.has(b), app.stacks.members(a).length];
      const drag = async (el, x, y, type = "mouseup") => {
        const [fx, fy] = at(el);
        const send = (kind, px, py, buttons) => window.synthesizeMouseEvent(kind, px, py, { button: 0, buttons, clickCount: 1 }, { isDOMEventSynthesized: true });
        send("mousedown", fx, fy, 1);
        for (let i = 1; i <= 8; i++) {
          send("mousemove", fx + ((x - fx) * i) / 8, fy + ((y - fy) * i) / 8, 1);
          await frames();
        }
        const marks = [!!document.querySelector(".cv-chip"), !!document.querySelector(".cv-target")];
        if (type === "deactivate") {
          window.dispatchEvent(new Event("deactivate"));
        }
        send("mouseup", x, y, 0);
        await sleep(100);
        return marks;
      };
      const tab = id => app.cards.get(app.stacks.frontOf(id)).head.querySelector(`[data-tab="${id}"] .cv-tab-go`);
      const out = {};
      const box = app.stage.host.getBoundingClientRect();
      await drag(tab(b), box.x + 700, box.y + 400, "deactivate");
      out.cancelled = shape();
      out.chip = await drag(tab(b), box.x + 700, box.y + 400);
      await sleep(900);
      const card = app.model.cards.get(b);
      out.torn = [...shape(), card.from === app.model.cards.get(a).uid, gBrowser.selectedTab === child, !document.querySelector(".cv-chip")];
      app.commands.undo();
      out.undone = app.stacks.members(a).length;
      app.commands.redo();
      out.redone = shape();
      const one = app.stacks.card(a);
      const two = app.stacks.card(b);
      out.apart = one.x + one.w <= two.x || two.x + two.w <= one.x || one.y + one.h <= two.y || two.y + two.h <= one.y;
      app.camera.set({ ...app.model.camera, k: 0.4 });
      app.camera.home();
      app.camera.zoom(1);
      app.render();
      await sleep(400);
      const title = app.cards.get(b).head;
      const goal = app.cards.get(a).head.getBoundingClientRect();
      const grip = title.querySelector(".cv-title");
      out.target = await drag(grip.checkVisibility() && grip.getBoundingClientRect().width ? grip : title, goal.x + goal.width * 0.7, goal.y + goal.height / 2);
      out.joined = [app.model.cards.size, app.stacks.members(a).length, gBrowser.selectedTab === child, app.model.cards.has(b), !document.querySelector(".cv-target")];
      app.commands.undo();
      out.split = shape();
      return out;
    });
    assert.deepEqual(r, {
      cancelled: [true, false, 2],
      chip: [true, false],
      torn: [true, true, 1, true, true, true],
      undone: 2,
      redone: [true, true, 1],
      apart: true,
      target: [false, true],
      joined: [2, 2, true, true, true],
      split: [true, true, 1],
    });
  });

  it("offers other layouts on a right-click of Tidy", async () => {
    const r = await browser.run(async () => {
      await addPage("A", "#fee");
      await addPage("B", "#efe");
      app.render();
      const button = app.stage.hud.button("tidy");
      button.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));
      const popup = document.getElementById("canvasfox-menu");
      await waitFor(() => popup.state === "open", "menu open");
      const labels = [...popup.children].map(i => i.getAttribute("label"));
      popup.children[3].doCommand();
      popup.hidePopup();
      await frames();
      const spots = key => new Set([...app.model.cards.values()].map(c => c[key])).size;
      const column = [spots("x"), spots("y")];
      app.commands.arrange("row");
      return { count: labels.length, third: labels[3], column, row: [spots("x"), spots("y")] };
    });
    assert.deepEqual(r, { count: 6, third: "Line, top to bottom", column: [1, 3], row: [3, 1] });
  });

  it("undoes moves, tidy and closed tabs", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Back", "#ffe");
      app.render();
      const id = app.tabs.idOf(tab);
      const card = () => app.model.cards.get(id);
      const x = card().x;
      app.model.selection = new Set([id]);
      app.commands.nudge(300, 0);
      const moved = card().x - x;
      app.commands.undo();
      const undone = card().x === x;
      app.commands.redo();
      const redone = card().x - x;
      app.commands.tidy();
      app.commands.undo();
      const untidied = card().x - x;
      app.commands.deleteItems([id]);
      const closed = gBrowser.tabs.length;
      app.stage.toast.el.querySelector("button").click();
      await waitFor(() => gBrowser.tabs.some(t => t.label === "Back"), "tab reopened");
      const again = await waitFor(() => {
        const back = gBrowser.tabs.find(t => t.label === "Back");
        const found = back && app.model.cards.get(app.tabs.idOf(back));
        return found && Math.round(found.x - x) === 300 && found;
      }, "place restored");
      return { moved, undone, redone, untidied, closed, place: Math.round(again.x - x) };
    });
    assert.deepEqual(r, { moved: 300, undone: true, redone: 300, untidied: 300, closed: 1, place: 300 });
  });

  it("shows no undo message by default, and reopens a closed tab on request", async () => {
    const r = await browser.run(async () => {
      Services.prefs.clearUserPref("canvasfox.undoBar");
      const id = app.tabs.idOf(await addPage("Quiet", "#eef"));
      app.render();
      app.commands.deleteItems([id]);
      const hidden = app.stage.toast.el.hidden;
      const closed = gBrowser.tabs.length;
      await waitFor(() => SessionStore.getClosedTabDataForWindow(window).some(t => t.title === "Quiet"), "tab recorded");
      app.commands.reopenTab();
      await waitFor(() => gBrowser.tabs.some(t => t.label === "Quiet"), "tab reopened");
      Services.prefs.setBoolPref("canvasfox.undoBar", true);
      return { hidden, closed };
    });
    assert.deepEqual(r, { hidden: true, closed: 1 });
  });

  it("lets Firefox's own pages scroll, zoom at the pointer and take clicks", async () => {
    const r = await browser.run(async () => {
      const first = app.tabs.selectedId();
      const tab = gBrowser.addTab("about:preferences", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      const doc = () => tab.linkedBrowser.contentDocument;
      await waitFor(() => doc()?.readyState === "complete" && doc().documentURI.startsWith("about:preferences"), "settings page");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const scroller = await waitFor(() => [doc().scrollingElement, ...doc().querySelectorAll("*")].find(e => e.scrollHeight > e.clientHeight + 50 && /auto|scroll/.test(doc().defaultView.getComputedStyle(e).overflowY)), "scrollable area");
      await frames();
      const before = { ...app.model.camera };
      await sleep(450);
      wheel(tab.linkedBrowser, 200);
      await waitFor(() => scroller.scrollTop > 0, "settings page scrolled").catch(() => null);
      const scrolled = scroller.scrollTop > 0;
      const still = app.model.camera.x === before.x && app.model.camera.y === before.y;
      const box = gBrowser.tabbox.getBoundingClientRect();
      const [px, py] = at(tab.linkedBrowser);
      const world = c => [(px - box.x - c.x) / c.k, (py - box.y - c.y) / c.k];
      const from = world(app.model.camera);
      wheel(tab.linkedBrowser, 40, true);
      await waitFor(() => app.model.camera.k < before.k, "zoomed out");
      await frames();
      const to = world(app.model.camera);
      const anchored = Math.hypot(to[0] - from[0], to[1] - from[1]) < 8;
      await app.camera.focus(id);
      const view = { ...app.model.camera };
      app.select(first);
      await frames();
      app.camera.set(view);
      await frames();
      const other = app.tabs.selectedId() === first;
      click(tab.linkedBrowser);
      await frames();
      const picked = other && app.tabs.selectedId() === id;
      gBrowser.removeTab(tab, { animate: false });
      return { scrolled, still, anchored, picked };
    });
    assert.deepEqual(r, { scrolled: true, still: true, anchored: true, picked: true });
  });

  it("goes to a link's new tab on Ctrl+click, not on middle-click", async () => {
    const r = await browser.run(async () => {
      const tab = gBrowser.addTab(`data:text/html,${encodeURIComponent('<title>Links</title><a href="about:blank" style="position:fixed;inset:0">go</a>')}`, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => tab.label === "Links", "links page");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      await frames();
      const press = async (button, modifiers) => {
        const count = gBrowser.tabs.length;
        for (const type of ["mousedown", "mouseup"]) {
          window.synthesizeMouseEvent(type, ...at(tab.linkedBrowser), { button, buttons: type === "mouseup" ? 0 : button ? 4 : 1, clickCount: 1, modifiers }, { isDOMEventSynthesized: true });
        }
        await waitFor(() => gBrowser.tabs.length > count, "link opened");
        await sleep(300);
        return gBrowser.tabs.at(-1);
      };
      const background = await press(1, 0);
      const stayed = gBrowser.selectedTab === tab;
      gBrowser.removeTab(background, { animate: false });
      await app.camera.focus(id);
      await frames();
      const opened = await press(0, window.windowUtils.MODIFIER_CONTROL);
      const went = gBrowser.selectedTab === opened;
      const box = app.model.cards.get(app.tabs.idOf(opened));
      const { x, k } = app.model.camera;
      const centred = Math.abs((box.x + box.w / 2) * k + x - app.stage.size().w / 2) < 2;
      Services.prefs.setBoolPref("canvasfox.followTabs", true);
      await waitFor(() => app.settings.followTabs, "setting on");
      await app.camera.focus(id);
      await frames();
      await press(1, 0);
      const middle = ![tab, opened].includes(gBrowser.selectedTab);
      await app.camera.focus(id);
      await frames();
      const count = gBrowser.tabs.length;
      const menu = document.getElementById("contentAreaContextMenu");
      const [x0, y0] = at(tab.linkedBrowser);
      window.synthesizeMouseEvent("contextmenu", x0, y0, { button: 2, clickCount: 1 }, { isDOMEventSynthesized: true });
      await waitFor(() => menu.state === "open", "link menu");
      menu.activateItem(document.getElementById("context-openlinkintab"));
      await waitFor(() => gBrowser.tabs.length > count, "opened from the menu");
      await waitFor(() => gBrowser.selectedTab !== tab, "went there from the menu");
      Services.prefs.clearUserPref("canvasfox.followTabs");
      return { stayed, went, centred, middle };
    });
    assert.deepEqual(r, { stayed: true, went: true, centred: true, middle: true });
  });

  it("selects and moves pages, notes and drawings together", async () => {
    const r = await browser.run(async () => {
      const page = app.tabs.selectedId();
      const note = app.notes.create({ text: "with" });
      app.notes.activate(null);
      const { SHEET } = ChromeUtils.importESModule("chrome://canvasfox/content/core/notes.mjs");
      app.paint.act("tool", "pen");
      app.ink.begin(SHEET, -300, -300, 0.5);
      app.ink.extend(-200, -200, 0.5);
      app.ink.end();
      const ink = app.notes.strokes().at(-1).id;
      app.commands.selectAll();
      const all = [page, note, ink].every(id => app.model.selection.has(id));
      const spots = () => [page, note, ink].map(id => app.items.rect(id).x);
      const from = spots();
      app.commands.nudge(100, 0);
      const by = spots().map((x, i) => Math.round(x - from[i]));
      app.commands.duplicate();
      const copies = [app.notes.all().length, app.notes.strokes().length];
      app.commands.undo();
      app.commands.undo();
      const back = spots().every((x, i) => Math.round(x - from[i]) === 0);
      app.model.selection = new Set([note, ink]);
      app.commands.deleteSelected();
      const gone = [app.notes.all().length, app.notes.strokes().length];
      app.commands.undo();
      const restored = [app.notes.all().length, app.notes.strokes().length];
      app.notes.erase([note, ink]);
      return { all, by, copies, back, gone, restored };
    });
    assert.deepEqual(r, { all: true, by: [100, 100, 100], copies: [2, 2], back: true, gone: [0, 0], restored: [1, 1] });
  });

  it("finds pages, notes and commands", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Bananas", "#ffe");
      gBrowser.selectedTab = gBrowser.tabs[0];
      const note = app.notes.create({ text: "Grocery list" });
      app.notes.activate(null);
      app.render();
      const { finder } = app.stage;
      const ask = text => {
        finder.input.value = text;
        finder.input.dispatchEvent(new Event("input", { bubbles: true }));
        return finder.el.querySelector(".cv-find-row b")?.textContent;
      };
      const key = k => finder.input.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
      document.getElementById("canvasfox").focus();
      document.getElementById("canvasfox").dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true }));
      const open = !finder.el.hidden && document.activeElement === finder.input;
      const hits = [ask("grocer"), ask("tidy"), ask("banan")];
      key("Enter");
      const went = gBrowser.selectedTab === tab;
      app.commands.find();
      key("Escape");
      app.notes.erase([note]);
      return { open, hits, went, closed: finder.el.hidden };
    });
    assert.deepEqual(r, { open: true, hits: ["Grocery list", "Tidy the canvas", "Bananas"], went: true, closed: true });
  });

  it("pastes text, links and pictures onto the canvas", async () => {
    const r = await browser.run(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 150;
      canvas.getContext("2d").fillRect(0, 0, 300, 150);
      const blob = await new Promise(done => canvas.toBlob(done, "image/png"));
      const { copyText } = ChromeUtils.importESModule("chrome://canvasfox/content/bridge/clipboard.mjs");
      copyText("pasted words");
      await app.commands.paste();
      const text = app.notes.all().at(-1).text;
      const tabs = gBrowser.tabs.length;
      await app.commands.insert({ text: "https://example.invalid/" });
      const opened = gBrowser.tabs.length - tabs;
      await app.commands.insert({ images: [blob] });
      const picture = app.notes.all().at(-1);
      const view = app.notes.view(picture.id);
      await waitFor(() => !view.picture.hidden && view.picture.naturalWidth === 300, "picture shown");
      return { text, opened, size: [picture.w, picture.h - 32], file: picture.image.endsWith(".png"), chosen: app.model.selection.has(picture.id) };
    });
    assert.deepEqual(r, { text: "pasted words", opened: 1, size: [300, 150], file: true, chosen: true });
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const picture = app.notes.all().find(n => n.image);
      await waitFor(() => app.notes.view(picture.id).picture.naturalWidth === 300, "picture loads again");
      const count = app.notes.all().length;
      app.notes.erase(app.notes.all().map(n => n.id));
      return count;
    });
    assert.equal(after, 2);
  });

  it("types straight on the canvas and drops empty text", async () => {
    const r = await browser.run(async () => {
      await app.commands.overview();
      const under = document.getElementById("canvasfox");
      app.commands.draw();
      document.querySelector('.cv-paintbar [data-tool="text"]').click();
      mouse(under, "mousedown", 12, 90);
      mouse(under, "mouseup", 12, 90);
      const id = app.notes.active;
      const made = [app.notes.get(id).paper, document.activeElement === app.notes.view(id).text];
      app.notes.activate(null);
      const dropped = !app.notes.get(id);
      app.commands.dismiss();
      return { made, dropped };
    });
    assert.deepEqual(r, { made: ["clear", true], dropped: true });
  });

  it("changes a shortcut, the look and the page size", async () => {
    const r = await browser.run(async () => {
      const under = document.getElementById("canvasfox");
      const { help, host, panel } = app.stage;
      app.commands.help();
      help.el.querySelector('[data-key="settings"]').click();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true, cancelable: true }));
      const shown = help.el.querySelector('[data-key="settings"]').textContent;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      under.focus();
      under.dispatchEvent(new KeyboardEvent("keydown", { key: "j", bubbles: true, cancelable: true }));
      const opened = !panel.el.hidden && help.el.hidden;
      panel.el.querySelector(`[data-set="backdrop"][data-value='"slate"']`).click();
      panel.el.querySelector(`[data-set="accent"][data-value='"#e93d82"']`).click();
      const look = [host.getAttribute("cv-backdrop"), getComputedStyle(under).getPropertyValue("--cv-accent")];
      const row = panel.el.querySelector('[data-row="picture"]');
      const fitting = [row.checkVisibility()];
      panel.el.querySelector(`[data-set="backdrop"][data-value='"theme"']`).click();
      fitting.push(row.checkVisibility());
      const snap = panel.el.querySelector('[data-row="snap"]');
      snap.querySelector("span").click();
      const flipped = [app.settings.snap, snap.querySelector("button").getAttribute("aria-checked")];
      const again = panel.el.querySelector('[data-link="reset"]');
      again.click();
      const asked = [host.getAttribute("cv-backdrop"), again.textContent];
      again.click();
      const reset = [host.getAttribute("cv-backdrop"), app.settings.updateMode, app.settings.snap, again.textContent];
      app.commands.settings();
      Services.prefs.clearUserPref("canvasfox_keys");
      const id = app.tabs.selectedId();
      const point = { x: 5, y: 5 };
      const menu = app.menu.itemsFor(app.cards.get(id).head, point).filter(Boolean);
      menu.find(([label]) => label === "Page size")[1][1][1]();
      const { w, h, fit } = app.model.cards.get(id);
      app.commands.pageSize(id);
      const canvas = app.menu.itemsFor(under, point).filter(Boolean).map(([label]) => label);
      return { shown, opened, look, fitting, flipped, asked, reset, phone: [w, h, fit], again: app.model.cards.get(id).fit, canvas: canvas.slice(0, 3) };
    });
    assert.deepEqual(r, { shown: "J", opened: true, look: ["slate", "#e93d82"], fitting: [false, true], flipped: [false, "false"], asked: ["theme", "Click again to reset"], reset: ["system", "ask", true, "Reset settings"], phone: [390, 844, false], again: true, canvas: ["New tab here", "New note here", "Paste here"] });
  });

  it("moves the view evenly while dragging on the map, over pages too", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Mapped", "#eef");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id, 0.5);
      const start = app.model.camera;
      app.camera.set({ ...start, x: start.x - 6000, y: start.y - 3000 });
      app.model.selection.clear();
      await frames();
      const { map } = app.stage;
      const { w, h } = app.stage.size();
      const middle = () => ({ x: (w / 2 - app.model.camera.x) / 0.5, y: (h / 2 - app.model.camera.y) / 0.5 });
      const area = map.el.getBoundingClientRect();
      const spot = c => {
        const a = map.toWorld({ clientX: area.left, clientY: area.top });
        const b = map.toWorld({ clientX: area.left + 100, clientY: area.top });
        const k = 100 / (b.x - a.x);
        return [area.left + (c.x - a.x) * k, area.top + (c.y - a.y) * k];
      };
      const card = app.model.cards.get(id);
      const from = middle();
      const [x, y] = spot(from);
      const [tx, ty] = spot({ x: card.x + card.w / 2, y: card.y + card.h / 2 });
      const send = (type, px, py) => window.synthesizeMouseEvent(type, px, py, { button: 0, buttons: type === "mouseup" ? 0 : 1, clickCount: 1 }, { isDOMEventSynthesized: true });
      send("mousedown", x + 2, y + 1);
      const grabbed = Math.hypot(middle().x - from.x, middle().y - from.y) < 1;
      const steps = [];
      let last = middle();
      let hidden = false;
      for (let i = 1; i <= 10; i++) {
        send("mousemove", x + 2 + (tx - x) * i / 10, y + 1 + (ty - y) * i / 10);
        await frames();
        const now = middle();
        steps.push(Math.hypot(now.x - last.x, now.y - last.y));
        last = now;
        hidden ||= map.el.hidden;
      }
      send("mouseup", tx + 2, ty + 1);
      await frames();
      const even = Math.max(...steps) / Math.min(...steps) < 1.2;
      const arrived = Math.hypot(last.x - card.x - card.w / 2, last.y - card.y - card.h / 2) < card.w * 0.2;
      return { grabbed, even, hidden, arrived };
    });
    assert.deepEqual(r, { grabbed: true, even: true, hidden: false, arrived: true });
  });

  it("shows the map only when something is out of view", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Far", "#eef");
      app.render();
      Object.assign(app.model.cards.get(app.tabs.idOf(tab)), { x: 9000 });
      await app.commands.overview();
      const { map } = app.stage;
      const fits = map.el.hidden;
      app.camera.set({ k: 0.3, x: 0, y: 0 });
      const away = map.el.hidden;
      const { x } = app.model.camera;
      mouse(map.el, "mousedown", 150, 60);
      mouse(map.el, "mouseup", 150, 60);
      const went = app.model.camera.x < x;
      await app.camera.focus(app.tabs.selectedId());
      return { fits, away, went, near: map.el.hidden };
    });
    assert.deepEqual(r, { fits: true, away: false, went: true, near: true });
  });

  it("gives each window its own notes", async () => {
    const r = await browser.run(async () => {
      const id = app.notes.create({ text: "first window" });
      const open = async options => {
        const win = OpenBrowserWindow(options);
        const other = await waitFor(() => Canvasfox.get(win), "second window ready", 20000);
        const seen = other.notes.all().length;
        const board = other.notes.board.id !== app.notes.board.id;
        win.close();
        return [seen, board];
      };
      const normal = await open();
      const secret = await open({ private: true });
      app.notes.erase([id]);
      return { normal, secret };
    });
    assert.deepEqual(r, { normal: [0, true], secret: [0, true] });
  });

  it("follows its own Light or Dark theme whatever the system uses", async () => {
    const r = await browser.run(async () => {
      const read = async theme => {
        Services.prefs.setStringPref("canvasfox.theme", theme);
        await new Promise(done => setTimeout(done, 100));
        const style = getComputedStyle(app.stage.host);
        return [app.stage.dark(), style.getPropertyValue("--cv-text").trim(), getComputedStyle(app.stage.under).colorScheme];
      };
      Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1);
      const light = await read("light");
      Services.prefs.setIntPref("ui.systemUsesDarkTheme", 0);
      const dark = await read("dark");
      Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
      Services.prefs.clearUserPref("canvasfox.theme");
      return { light, dark };
    });
    assert.deepEqual(r, { light: [false, "#1d1d1f", "light"], dark: [true, "#f5f5f7", "dark"] });
  });

  it("calls itself Canvasfox and shows its own logo", async () => {
    const r = await browser.run(async () => {
      const [about] = new Localization(["branding/brand.ftl", "browser/aboutDialog.ftl"], true).formatMessagesSync([{ id: "aboutDialog-title" }]);
      const logo = await (await fetch("chrome://branding/content/about-logo.png")).text();
      const name = Services.strings.createBundle("chrome://branding/locale/brand.properties").GetStringFromName("brandShortName");
      const { RemoteL10n } = ChromeUtils.importESModule("resource:///modules/asrouter/RemoteL10n.sys.mjs");
      const card = await RemoteL10n.formatLocalizableText({ string_id: "set-default-menu-message-row-layout-title" });
      return { title: document.title.endsWith("Canvasfox"), about: about.attributes[0].value, logo: logo.includes("<svg"), name, card };
    });
    assert.deepEqual(r, { title: true, about: "About Canvasfox", logo: true, name: "Canvasfox", card: "Make Canvasfox your primary browser" });
  });

  it("keeps a why label on a page across a restart", { timeout: 180000 }, async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Reason", "#fee");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      const offer = app.cards.get(id).head.querySelector(".cv-why").textContent;
      app.commands.why(id);
      const editor = await waitFor(() => app.cards.get(id).head.querySelector(".cv-why-edit:not([hidden])"), "editor");
      editor.textContent = "  check the\n price  ";
      editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await frames();
      return [offer, app.model.cards.get(id).why, app.cards.get(id).head.querySelector(".cv-why").textContent, editor.hidden];
    });
    assert.deepEqual(r, ["Note\u2026", "check the price", "check the price", true]);
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const tab = await waitFor(() => gBrowser.tabs.find(t => t.label === "Reason"), "tab restored");
      app.render();
      return app.model.cards.get(app.tabs.idOf(tab)).why;
    });
    assert.equal(after, "check the price");
  });

  it("leaves a restorable ghost that expires after a page is closed", { timeout: 60000 }, async () => {
    const r = await browser.run(async () => {
      Services.prefs.clearUserPref("canvasfox.ghost");
      await waitFor(() => app.settings.ghost === 1, "one second by default");
      app.commands.settings();
      await frames();
      const middle = el => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2;
      const off = Math.abs(middle(app.stage.panel.el) - middle(app.stage.host));
      if (off > 1.5) {
        throw new Error(`settings not centered: ${off}`);
      }
      const link = name => app.stage.panel.el.querySelector(`[data-link="${name}"]`).getBoundingClientRect();
      const row = app.stage.panel.el.querySelector(".cv-links-row").getBoundingClientRect().right;
      if (Math.abs(link("reset").right - row) > 1.5) {
        throw new Error(`reset not on the right: ${link("reset").right} ${row}`);
      }
      app.commands.settings();
      const field = app.stage.panel.el.querySelector('[data-num="ghost"]');
      field.value = "42";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await waitFor(() => app.settings.ghost === 42, "any number of seconds");
      app.stage.panel.el.querySelector('button[data-num="ghost"][data-by="1"]').click();
      await waitFor(() => app.settings.ghost === 43, "one more");
      Services.prefs.setIntPref("canvasfox.ghost", 8);
      const hub = await addPage("Root", "#fee");
      const leaf = await addPage("Leaf", "#efe", hub);
      app.render();
      const id = app.tabs.idOf(leaf);
      app.model.cards.get(id).x += 0.12345;
      app.save([id]);
      const { x, y } = app.model.cards.get(id);
      await app.camera.overview();
      app.commands.deleteItems([id]);
      await frames();
      const prompt = () => app.stage.prompts.querySelector(".cv-ghost:not(.cv-poof)");
      const shown = [!!prompt(), app.stage.ghosts.childElementCount, app.stage.links.el.querySelectorAll(".cv-gapped").length];
      const button = prompt().querySelector(".cv-ghost-restore");
      const spot = button.getBoundingClientRect();
      const { head } = [...app.cards.values()][0];
      const style = head.getAttribute("style");
      head.hidden = false;
      Object.assign(head.style, { translate: "none", transform: "none", left: "0", top: "0", width: "100%", height: "100%", pointerEvents: "auto", zIndex: 99999 });
      const onTop = document.elementFromPoint(spot.x + spot.width / 2, spot.y + spot.height / 2) === button;
      head.setAttribute("style", style);
      if (!onTop) {
        throw new Error("prompt is under a page title");
      }
      button.click();
      const back = await waitFor(() => gBrowser.tabs.find(t => t.label === "Leaf"), "restored");
      await waitFor(() => !app.stage.prompts.childElementCount, "ghost gone");
      app.render();
      const card = app.model.cards.get(app.tabs.idOf(back));
      const same = [Math.hypot(card.x - x, card.y - y) < 0.01, app.stage.links.el.querySelectorAll(".cv-link:not(.cv-gapped)").length];
      app.settings.ghost = 1;
      app.commands.deleteItems([app.tabs.idOf(back)]);
      await waitFor(() => !app.stage.prompts.childElementCount, "expired", 4000);
      const left = [app.stage.ghosts.childElementCount, app.stage.links.el.querySelectorAll(".cv-gapped").length];
      Services.prefs.setIntPref("canvasfox.ghost", 0);
      return { shown, same, left };
    });
    assert.deepEqual(r, { shown: [true, 1, 1], same: [true, 1], left: [0, 0] });
  });

  it("keeps the view on a restored page", async () => {
    const r = await browser.run(async () => {
      const far = await addPage("Far", "#fef");
      app.render();
      const place = tab => {
        const id = app.tabs.idOf(tab);
        Object.assign(app.model.cards.get(id), { x: 9000, y: 5000 });
        app.save([id]);
        return id;
      };
      const shown = () => {
        const r = panelOf(gBrowser.selectedTab).getBoundingClientRect();
        const s = app.stage.host.getBoundingClientRect();
        const x = r.x + r.width / 2;
        const y = r.y + r.height / 2;
        return x > s.left && x < s.right && y > s.top && y < s.bottom;
      };
      Services.prefs.setIntPref("canvasfox.ghost", 8);
      await waitFor(() => app.settings.ghost === 8, "ghost on");
      place(far);
      await app.camera.overview();
      gBrowser.removeTab(far, { animate: false });
      await waitFor(() => app.stage.prompts.querySelector(".cv-ghost-restore"), "ghost");
      app.stage.prompts.querySelector(".cv-ghost-restore").click();
      await sleep(1000);
      const restored = [shown(), app.model.camera.k, gBrowser.selectedTab.label, document.activeElement === gBrowser.selectedBrowser];
      Services.prefs.setIntPref("canvasfox.ghost", 0);
      await waitFor(() => app.settings.ghost === 0, "ghost off");
      const again = gBrowser.selectedTab;
      await app.camera.focus(place(again));
      gBrowser.removeTab(again, { animate: false });
      await sleep(500);
      SessionStore.undoCloseTab(window, 0);
      await sleep(1000);
      return { restored, landed: shown(), title: gBrowser.selectedTab.label };
    });
    assert.deepEqual(r, { restored: [true, 0.85, "Far", true], landed: true, title: "Far" });
  });

  it("starts a window at the page zoom, styled and without a flash", { timeout: 60000 }, async () => {
    const r = await browser.run(async () => {
      let covered = null;
      const look = win => {
        const style = id => win.getComputedStyle(win.document.getElementById(id));
        covered = [win.document.documentElement.hasAttribute("cv-opening"), style("tabbrowser-tabpanels").opacity, style("tabbrowser-tabbox").backgroundImage !== "none"];
      };
      Services.obs.addObserver(look, "browser-delayed-startup-finished");
      const win = OpenBrowserWindow();
      const root = () => win.document?.documentElement;
      await waitFor(() => covered, "window open");
      Services.obs.removeObserver(look, "browser-delayed-startup-finished");
      const other = await waitFor(() => Canvasfox.get(win), "app in the new window");
      const icon = win.getComputedStyle(win.document.querySelector(".cv-ph-icon")).width;
      await waitFor(() => !root().hasAttribute("cv-opening"), "uncovered");
      const first = [other.model.cards.size, other.model.camera.k, other.browsing];
      other.commands.newTab();
      await waitFor(() => other.model.cards.size === 2 && other.model.camera.k === first[1], "same zoom for a new tab");
      win.close();
      return { covered, icon, first };
    });
    assert.deepEqual(r, { covered: [true, "0", true], icon: "32px", first: [1, 0.85, true] });
  });

  it("steps the zoom buttons through page zoom and full size, and gives the page back the focus", async () => {
    const r = await browser.run(async () => {
      const button = cmd => app.stage.hud.el.querySelector(`[data-cmd="${cmd}"]`);
      const press = async cmd => {
        const el = button(cmd);
        el.focus();
        el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
        await sleep(50);
        return Math.round(app.model.camera.k * 1000) / 1000;
      };
      const ks = [];
      for (const cmd of ["zoomIn", "zoomOut", "zoomOut", "zoomIn", "zoomIn", "actual"]) {
        ks.push(await press(cmd));
      }
      return { ks, page: document.activeElement === gBrowser.selectedBrowser, stuck: app.stage.hud.el.matches(":focus-within") };
    });
    assert.deepEqual(r, { ks: [1, 0.85, 0.68, 0.85, 1, 0.85], page: true, stuck: false });
  });

  it("opens a tab where you double-click at full size, whatever size the current page has", async () => {
    const r = await browser.run(async () => {
      const phone = await addPage("Phone", "#eef");
      app.render();
      const id = app.tabs.idOf(phone);
      await app.camera.focus(id);
      app.commands.pageSize(id, 390, 844);
      await sleep(50);
      const view = app.stage.host.getBoundingClientRect();
      const page = panelOf(phone).getBoundingClientRect();
      const centred = Math.abs(page.x + page.width / 2 - view.x - view.width / 2) < 2;
      app.commands.newTab({ x: 20, y: 20 });
      await frames();
      app.render();
      const { w, h, fit } = app.model.cards.get(app.tabs.selectedId());
      const full = app.defaultSize();
      return { centred, full: w === full.w && h === full.h, fit };
    });
    assert.deepEqual(r, { centred: true, full: true, fit: true });
  });

  it("shows everything on the first press after a tab opens, and refits it when the window changes", async () => {
    const r = await browser.run(async () => {
      app.camera.home();
      await addPage("Second", "#efe");
      app.render();
      await app.camera.focus(app.tabs.selectedId());
      await app.commands.toggle();
      const wide = app.model.camera.k;
      const { innerWidth, innerHeight } = window;
      window.resizeBy(-300, 0);
      await waitFor(() => window.innerWidth < innerWidth - 200, "narrower");
      await frames();
      await sleep(100);
      const refitted = app.camera.atHome();
      window.resizeBy(innerWidth - window.innerWidth, innerHeight - window.innerHeight);
      await waitFor(() => window.innerWidth === innerWidth, "as before");
      await frames();
      await sleep(100);
      await app.commands.toggle();
      return { wide: wide < 0.6, refitted, back: app.model.camera.k };
    });
    assert.deepEqual(r, { wide: true, refitted: true, back: 0.85 });
  });

  it("lets go of closed pages and pauses the others while minimized", async () => {
    const r = await browser.run(async () => {
      const tabs = [await addPage("Keep", "#efe"), await addPage("Drop", "#fee")];
      app.render();
      await app.camera.overview();
      const gone = tabs[1].linkedBrowser;
      const held = gBrowser.canvasBrowsers.has(gone);
      gBrowser.removeTab(tabs[1], { animate: false });
      const kept = gBrowser.canvasBrowsers.has(gone);
      const active = () => tabs[0].linkedBrowser.docShellIsActive;
      const before = active();
      window.minimize();
      await waitFor(() => document.hidden, "minimized");
      await sleep(300);
      const paused = !active() && tabs[0].linkedBrowser.hasLayers;
      window.restore();
      await waitFor(() => !document.hidden && active(), "running again");
      return { held, kept, before, paused };
    });
    assert.deepEqual(r, { held: true, kept: false, before: true, paused: true });
  });

  it("keeps a page fitted to the window when its corner is only clicked", async () => {
    const r = await browser.run(async () => {
      const id = app.tabs.selectedId();
      const el = app.cards.get(id).size;
      const fire = type => el.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX: 5, clientY: 5 }));
      fire("pointerdown");
      fire("pointerup");
      return app.model.cards.get(id).fit;
    });
    assert.equal(r, true);
  });

  it("never leaves one page on top of another", async () => {
    const r = await browser.run(async () => {
      const first = await addPage("Under", "#fee");
      const second = await addPage("Over", "#efe");
      app.render();
      const card = t => app.model.cards.get(app.tabs.idOf(t));
      const clash = () => {
        const all = [...app.model.cards.values()];
        return all.some((a, i) => all.slice(i + 1).some(b => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h));
      };
      app.commands.pageSize(app.tabs.idOf(first), card(first).w * 3, card(first).h);
      const grown = clash();
      await app.camera.overview();
      await app.commands.newTab({ x: (card(first).x + 10) * app.model.camera.k + app.model.camera.x, y: (card(first).y + 10) * app.model.camera.k + app.model.camera.y });
      await frames();
      app.render();
      const dropped = clash();
      Object.assign(card(second), { x: card(first).x, y: card(first).y });
      app.items.separate([app.tabs.idOf(second)]);
      return { grown, dropped, moved: clash() };
    });
    assert.deepEqual(r, { grown: false, dropped: false, moved: false });
  });

  it("restores layout and groups after a restart", { timeout: 180000 }, async () => {
    await browser.run(async () => {
      const tabs = [await addPage("Alpha", "#fee"), await addPage("Beta", "#efe")];
      app.render();
      const ids = tabs.map(t => app.tabs.idOf(t));
      Object.assign(app.model.cards.get(ids[0]), { x: 1234, y: -567, w: 500, h: 333, fit: false, zoom: 1.1 });
      app.save([ids[0]]);
      app.tabs.rename(app.tabs.group(ids), "Work");
      app.render();
      Services.prefs.setBoolPref("canvasfox.loadAll", true);
    });
    await browser.restart();
    const r = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const tab = await waitFor(() => gBrowser.tabs.find(t => t.label === "Alpha"), "tab restored");
      await waitFor(() => !app.tabs.unloaded().length, "loaded at startup");
      Services.prefs.clearUserPref("canvasfox.loadAll");
      app.render();
      const card = app.model.cards.get(app.tabs.idOf(tab));
      const { w, h } = app.stage.size();
      const screen = app.items.all().map(({ rect: c }) => [c.x, c.y, c.x + c.w, c.y + c.h].map((v, i) => v * app.model.camera.k + (i % 2 ? app.model.camera.y : app.model.camera.x)));
      const overview = screen.every(([l, t, right, bottom]) => l > -1 && t > -1 && right < w + 1 && bottom < h + 1);
      return { rect: [card.x, card.y, card.w, card.h].map(Math.round), zoom: card.zoom, group: tab.group?.label, all: app.cards.size === gBrowser.tabs.length, overview };
    });
    assert.deepEqual(r, { rect: [1234, -567, 500, 333], zoom: 1.1, group: "Work", all: true, overview: true });
  });

  it("keeps tabs inside one page after a restart", { timeout: 180000 }, async () => {
    await browser.run(async () => {
      Services.prefs.setBoolPref("canvasfox.pageTabs", true);
      await waitFor(() => app.settings.pageTabs, "setting");
      const first = await addPage("Host", "#eff");
      app.render();
      const child = await addPage("Child", "#fee", first);
      app.render();
      app.select(app.tabs.idOf(child));
      await frames();
    });
    await browser.restart();
    const r = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      await waitFor(() => gBrowser.tabs.some(t => t.label === "Child"), "tabs restored");
      app.render();
      const names = map => [...map.keys()].map(id => app.tabs.get(id).label);
      const kept = [names(app.model.cards).includes("Child"), names(app.model.under)];
      const waiting = app.tabs.unloaded().length;
      const rects = () => JSON.stringify([...app.model.cards, ...app.model.under].map(([id, c]) => [app.tabs.get(id).label, Math.round(c.x), Math.round(c.y)]).sort());
      const placed = rects();
      app.tabs.loadAll();
      await waitFor(() => !app.tabs.unloaded().length, "all loaded");
      await sleep(500);
      app.render();
      kept.push(rects() === placed, waiting > 0);
      Services.prefs.setBoolPref("canvasfox.pageTabs", false);
      await waitFor(() => !app.model.under.size, "spread");
      return kept;
    });
    assert.deepEqual(r, [true, ["Host"], true, true]);
  });

  it("labels an arrow with the clicked link and keeps where a clipping came from", async () => {
    const r = await browser.run(async () => {
      const guard = "security.data_uri.block_toplevel_data_uri_navigations";
      Services.prefs.setBoolPref(guard, false);
      const html = '<title>Hub</title><body style="margin:0"><a href="data:text/html,<title>Child</title>" style="display:block;width:400px;height:200px;font-size:40px">Read the tide table</a><button style="width:400px;height:100px" onclick="getSelection().selectAllChildren(document.querySelector(\'a\'));document.execCommand(\'copy\')">copy</button>';
      const hub = gBrowser.addTab(`data:text/html,${encodeURIComponent(html)}`, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => hub.label === "Hub", "hub");
      gBrowser.selectedTab = hub;
      app.render();
      await app.camera.focus(app.tabs.idOf(hub), 0.8);
      await frames();
      const ctrl = { button: 0, clickCount: 1, modifiers: Ci.nsIDOMWindowUtils.MODIFIER_CONTROL };
      for (const type of ["mousedown", "mouseup"]) {
        window.synthesizeMouseEvent(type, ...at(hub.linkedBrowser, 60, 40), { ...ctrl, buttons: type === "mouseup" ? 0 : 1 }, { isDOMEventSynthesized: true });
      }
      const child = await waitFor(() => gBrowser.tabs.find(t => t.label === "Child"), "child tab");
      app.render();
      const via = app.model.cards.get(app.tabs.idOf(child)).via;
      await waitFor(() => gBrowser.selectedTab === child, "followed");
      await sleep(300);
      await app.camera.overview();
      await frames();
      app.render();
      const shown = () => [...app.stage.links.tags.children].find(t => !t.hidden)?.textContent;
      const named = shown();
      app.camera.set({ ...app.model.camera, x: app.model.camera.x + 20000 });
      await frames();
      app.render();
      const tag = shown();

      gBrowser.selectedTab = hub;
      await app.camera.focus(app.tabs.idOf(hub), 0.8);
      await frames();
      const note = await waitFor(async () => {
        click(hub.linkedBrowser, 60, 240);
        await sleep(300);
        await app.commands.paste({ x: 100, y: 100 });
        const made = app.notes.all().at(-1);
        if (made && made.text !== "Read the tide table") {
          app.notes.erase([made.id]);
          return null;
        }
        return made;
      }, "clipping pasted");
      app.notes.layout();
      const foot = document.querySelector(`[data-note="${note.id}"] .cv-note-source`);
      const out = { via, named: named ?? null, tag, text: note.text, source: note.source?.title, foot: foot.hidden ? null : foot.textContent };
      app.notes.erase([note.id]);
      Services.prefs.clearUserPref(guard);
      return out;
    });
    assert.deepEqual(r, { via: "Read the tide table", named: null, tag: "Read the tide table", text: "Read the tide table", source: "Hub", foot: "Hub" });
  });

  it("brings back notes and drawings of closed windows, but not into a private one", async () => {
    const r = await browser.run(async () => {
      const open = async options => {
        const win = OpenBrowserWindow(options);
        return [win, await waitFor(() => Canvasfox.get(win), "second window")];
      };
      const close = async win => {
        win.close();
        await sleep(500);
      };
      app.commands.bringLost();
      const before = [app.notes.all().length, app.notes.strokes().length];
      const [win, other] = await open();
      other.notes.create({ text: "kept" });
      other.ink.begin("sheet", 0, 0, 0.5, 1);
      other.ink.extend(100, 100, 0.5);
      other.ink.end();
      await close(win);
      const [secret, hidden] = await open({ private: true });
      const inPrivate = hidden.commands.lost();
      hidden.commands.bringLost();
      const taken = hidden.notes.all().length;
      await close(secret);
      const lost = app.commands.lost();
      app.commands.bringLost();
      app.commands.undo();
      const now = [app.notes.all().length, app.notes.strokes().length];
      const left = app.commands.lost();
      app.commands.clearNotes(false);
      return { inPrivate, taken, lost, back: now.map((n, i) => n - before[i]), left };
    });
    assert.deepEqual(r, { inPrivate: "", taken: 0, lost: "1 note, 1 drawing", back: [1, 1], left: "" });
  });

  it("hides the tab bar without touching the profile and gives your own tabs back", async () => {
    const r = await browser.run(async () => {
      const { prefs } = Services;
      const names = ["sidebar.revamp", "sidebar.verticalTabs", "sidebar.visibility"];
      const look = () => [prefs.getBoolPref(names[1]), prefs.getStringPref(names[2])];
      const own = names.map(n => prefs.prefHasUserValue(n));
      const hidden = [...look(), Math.round(gBrowser.tabContainer.getBoundingClientRect().height)];
      const show = async mode => {
        prefs.setStringPref("canvasfox.tabs", mode);
        await sleep(300);
      };
      await show("show");
      const shown = [look()[0], look()[1] !== "hide-sidebar", gBrowser.tabContainer.getBoundingClientRect().height > 0];
      prefs.setBoolPref(names[1], true);
      prefs.setStringPref(names[2], "expand-on-hover");
      await show("hide");
      const again = look();
      await show("show");
      const mine = look();
      names.forEach(n => prefs.clearUserPref(n));
      prefs.clearUserPref("canvasfox.tabs");
      await sleep(300);
      return { own, hidden, shown, again, mine, end: look() };
    });
    assert.deepEqual(r, { own: [false, false, false], hidden: [true, "hide-sidebar", 0], shown: [false, true, true], again: [true, "hide-sidebar"], mine: [true, "expand-on-hover"], end: [true, "hide-sidebar"] });
  });

  it("opens the source of a note that is a file on this computer", async () => {
    const r = await browser.run(async () => {
      const path = PathUtils.join(PathUtils.profileDir, "source.html");
      await IOUtils.writeUTF8(path, "<title>Local</title>");
      app.tabs.openUrl(PathUtils.toFileURI(path));
      await waitFor(() => gBrowser.selectedTab.label === "Local", "file opens");
      return gBrowser.selectedBrowser.currentURI.scheme;
    });
    assert.equal(r, "file");
  });

  it("shows the picture of a Firefox theme behind the canvas", async () => {
    const r = await browser.run(async () => {
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      const host = gBrowser.tabbox;
      const picture = () => getComputedStyle(host).backgroundImage.includes("url(");
      const pick = async value => {
        Services.prefs.setStringPref("canvasfox.backdrop", value);
        await sleep(200);
      };
      const dir = PathUtils.join(PathUtils.profileDir, "picture-theme");
      await IOUtils.makeDirectory(dir);
      await IOUtils.writeUTF8(PathUtils.join(dir, "sky.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="40"><rect width="300" height="40" fill="#f0f"/></svg>');
      await IOUtils.writeJSON(PathUtils.join(dir, "manifest.json"), { manifest_version: 2, name: "Picture", version: "1", browser_specific_settings: { gecko: { id: "picture@canvasfox.test" } }, theme: { images: { additional_backgrounds: ["sky.svg"] }, colors: { frame: "#202020", tab_background_text: "#fff" } } });
      const file = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      file.initWithPath(dir);
      await pick("theme");
      const without = picture();
      const addon = await AddonManager.installTemporaryAddon(file);
      await waitFor(picture, "theme picture on the canvas");
      const clear = !getComputedStyle(app.stage.under).backgroundImage.includes("url(");
      app.commands.pan(10, 0);
      const moving = window.windowUtils.imageAnimationMode === 0;
      const size = () => getComputedStyle(host).backgroundSize.split(", ")[1];
      const sizes = [size()];
      Services.prefs.setStringPref("canvasfox.picture", "repeat");
      await waitFor(() => size() === "auto", "picture at its own size");
      Services.prefs.clearUserPref("canvasfox.picture");
      await waitFor(() => size() === "cover", "picture fills again");
      await pick("system");
      const off = picture();
      await pick("theme");
      await addon.uninstall();
      await waitFor(() => !picture(), "picture goes with the theme");
      Services.prefs.clearUserPref("canvasfox.backdrop");
      return { without, clear, moving, off, sizes };
    });
    assert.deepEqual(r, { without: false, clear: true, moving: true, off: false, sizes: ["cover"] });
  });

  it("zooms with the wheel held down unless the setting is off, and keeps middle-click", async () => {
    const r = await browser.run(async () => {
      const html = '<title>Hold</title><body style="height:3000px"><a href="about:blank" style="position:fixed;inset:0">go</a><script>onmousedown=()=>document.title="pressed"</script>';
      const tab = gBrowser.addTab(`data:text/html,${encodeURIComponent(html)}`, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      await waitFor(() => tab.label === "Hold", "page");
      app.render();
      const id = app.tabs.idOf(tab);
      const [x, y] = at(gBrowser.tabbox);
      const send = (type, buttons, dx = 0) => window.synthesizeMouseEvent(type, x + dx, y, { button: 1, buttons, clickCount: 1 }, { isDOMEventSynthesized: true });
      const roll = () => window.windowUtils.sendWheelEvent(x, y, 0, 60, 0, 0, 0, 0, 1, 0);
      const tabsNow = () => gBrowser.tabs.length;
      const set = on => Services.prefs.setBoolPref("canvasfox.holdZoom", on);
      const standard = app.settings.holdZoom;
      set(true);
      await sleep(200);
      await app.camera.focus(id);
      await sleep(300);
      const k = app.model.camera.k;
      const before = tabsNow();
      send("mousedown", 4);
      await frames();
      roll();
      await waitFor(() => app.model.camera.k < k, "held wheel zooms over a page");
      send("mouseup", 0);
      await sleep(400);
      const quiet = tabsNow() === before && tab.label === "Hold" && !app.stage.host.classList.contains("cv-held");
      const after = app.model.camera.k;
      roll();
      await sleep(300);
      const released = app.model.camera.k === after;
      await app.camera.focus(id);
      await sleep(300);
      send("mousedown", 4);
      send("mouseup", 0);
      await waitFor(() => tabsNow() > before, "middle-click still opens the link");
      gBrowser.removeTab(gBrowser.tabs.at(-1), { animate: false });
      app.camera.set({ k: 0.3, x: 50000, y: 50000 });
      await frames();
      send("mousedown", 4);
      send("mousemove", 4, 40);
      await frames();
      roll();
      await waitFor(() => app.model.camera.k < 0.3, "held wheel zooms while panning");
      const [zoomed, left] = [app.model.camera.k, app.model.camera.x];
      send("mousemove", 4, 60);
      await frames();
      const pan = [app.model.camera.k === zoomed, Math.round(app.model.camera.x - left)];
      send("mouseup", 0, 60);
      set(false);
      await sleep(200);
      send("mousedown", 4);
      const still = app.model.camera.k;
      roll();
      await frames();
      send("mouseup", 0);
      const off = app.model.camera.k === still;
      Services.prefs.clearUserPref("canvasfox.holdZoom");
      return { standard, quiet, released, pan, off };
    });
    assert.deepEqual(r, { standard: false, quiet: true, released: true, pan: [true, 20], off: true });
  });

  it("keeps panning when a page slides under the pointer", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Glide", "#def");
      gBrowser.selectedTab = tab;
      app.render();
      await app.camera.focus(app.tabs.idOf(tab), 0.3);
      await frames();
      const box = panelOf(tab).getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y - 30;
      const roll = () => window.windowUtils.sendWheelEvent(x, y, 0, 60, 0, 0, 0, 0, 1, 0);
      const seen = [app.model.camera.y];
      for (let i = 0; i < 2; i++) {
        roll();
        await frames();
        seen.push(app.model.camera.y);
      }
      await sleep(700);
      roll();
      await sleep(300);
      seen.push(app.model.camera.y);
      return [seen[1] < seen[0], seen[2] < seen[1], seen[3] === seen[2]];
    });
    assert.deepEqual(r, [true, true, true]);
  });

  it("keeps the view still when a header button of another page is clicked", async () => {
    const r = await browser.run(async () => {
      const app = Canvasfox.get(window);
      const tab = gBrowser.addTab("data:text/html,other", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
      app.render();
      const [current, other] = [app.tabs.selectedId(), app.tabs.idOf(tab)];
      await app.camera.focus(current);
      app.camera.set({ ...app.model.camera, x: app.model.camera.x - 20000 });
      await new Promise(r => setTimeout(r, 300));
      const before = app.model.camera.x;
      app.stage.under.focus();
      app.cards.get(other).head.querySelector('[data-nav="reload"]').dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      await new Promise(r => setTimeout(r, 600));
      const result = [app.model.camera.x === before, app.tabs.selectedId() === current];
      gBrowser.removeTab(tab, { animate: false });
      return result;
    });
    assert.deepEqual(r, [true, true]);
  });
});
