import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, prepare } from "../../tools/browser.mjs";

const helpers = readFileSync(new URL("helpers.js", import.meta.url), "utf8");
const prefs = { "browser.download.folderList": 2, "browser.download.dir": join(tmpdir(), "canvasfox-test-downloads"), "ui.prefersReducedMotion": 1, canvasfox_hint: 3, "canvasfox.updates": false };

describe("canvasfox on official Firefox", () => {
  let browser;
  before(async () => {
    browser = await launch(prepare(), { prefs, helpers });
    await browser.run(() => waitFor(() => app, "app ready"));
  }, { timeout: 180000 });
  after(() => browser?.close());
  beforeEach(() =>
    browser.run(async () => {
      while (gBrowser.tabs.length > 1) {
        gBrowser.removeTab(gBrowser.tabs.at(-1), { animate: false });
      }
      app.model.selection.clear();
      app.render();
      await app.camera.focus(app.tabs.selectedId());
    })
  );

  it("shows live full-size pages at 80%", async () => {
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
    assert.deepEqual([r.cards, r.overlap, r.k, r.full, r.live], [2, false, 0.8, 1, true]);
    assert.ok(Math.abs(r.width - 0.8) < 0.01 && Math.abs(r.left - 0.1) < 0.01, JSON.stringify(r));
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
      app.commands.closeSelected();
      return { linked, arrows, grouped, tabs: gBrowser.tabs.length };
    });
    assert.deepEqual(r, { linked: true, arrows: 1, grouped: true, tabs: 1 });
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
      drag(app.cards.get(id).head, 90, 45);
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
      await waitFor(() => app.settings.zoom === 80, "zoom restored");
    });
  });

  it("moves to the tab that opens after closing the last one", async () => {
    await browser.run(async () => {
      for (const close of ["card", "keys"]) {
        app.camera.set({ k: 0.3, x: -900, y: -900 });
        const old = gBrowser.selectedTab;
        if (close === "card") {
          app.commands.closeSelected([app.tabs.idOf(old)]);
        } else {
          BrowserCommands.closeTabOrWindow();
        }
        await waitFor(() => gBrowser.tabs.length === 1 && gBrowser.selectedTab !== old, `new tab after ${close}`);
        await waitFor(() => app.model.camera.k === 0.8 && app.camera.comfortable(app.tabs.selectedId()), `focused after ${close}`);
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

  it("zooms each page to make up for the canvas, with its own controls", async () => {
    const r = await browser.run(async () => {
      const tab = await addPage("Zoom", "#eff");
      app.render();
      const id = app.tabs.idOf(tab);
      await app.camera.focus(id);
      await frames();
      const z = () => Math.round(tab.linkedBrowser.fullZoom * 100);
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
      return { beside, auto, navigated, full, bigger, reset: z(), others: Math.round(gBrowser.tabs[0].linkedBrowser.fullZoom * 100) };
    });
    assert.deepEqual(r, { beside: "cv-title", auto: 125, navigated: 125, full: 100, bigger: [143, "143%"], reset: 125, others: 125 });
  });

  it("closes every tab on the second click", async () => {
    const r = await browser.run(async () => {
      await addPage("A", "#fdd");
      await addPage("B", "#dfd");
      app.render();
      const button = app.stage.hud.el.querySelector('[data-cmd="closeAll"]');
      button.click();
      const asked = [button.textContent, gBrowser.tabs.length];
      button.click();
      return { asked, tabs: gBrowser.tabs.length, cards: app.cards.size, label: button.textContent };
    });
    assert.deepEqual(r, { asked: ["Close 3 tabs?", 3], tabs: 1, cards: 1, label: "Close all" });
  });

  it("types, paints, undoes and saves a note", async () => {
    const r = await browser.run(async () => {
      await app.notes.ready;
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
      const kept = !!app.notes.get(id);
      return { drawn, painted, undone, redone: app.notes.get(id).strokes.length, text: app.notes.get(id).text, saved: size > 1000, kept };
    });
    assert.deepEqual(r, { drawn: 1, painted: true, undone: [0, false], redone: 1, text: "remember this", saved: true, kept: true });
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      await app.notes.ready;
      const [note] = app.notes.rects();
      const result = [app.notes.rects().length, note.text, note.strokes.length];
      app.notes.remove(note.id);
      app.notes.remove(note.id);
      return [...result, app.notes.rects().length];
    });
    assert.deepEqual(after, [1, "remember this", 1, 0]);
  });

  it("deletes notes with the mouse, the bar and the Delete key", async () => {
    const r = await browser.run(async () => {
      await app.notes.ready;
      const count = () => app.notes.rects().length;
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
      app.notes.remove(app.notes.rects()[0].id);
      return { byMouse, byBar, byKey, far, left: count() };
    });
    assert.deepEqual(r, { byMouse: 0, byBar: 0, byKey: 0, far: "auto", left: 0 });
  });

  it("keeps the zoom icons while hovered", async () => {
    const image = await browser.run(async () => {
      const button = document.querySelector('[data-cmd="zoomIn"]');
      InspectorUtils.addPseudoClassLock(button, ":hover");
      const value = getComputedStyle(button).backgroundImage;
      InspectorUtils.removePseudoClassLock(button, ":hover");
      return value;
    });
    assert.match(image, /plus\.svg/);
  });

  it("adds no button to the Firefox toolbar", async () => {
    assert.equal(await browser.run(() => !!document.getElementById("canvasfox-button")), false);
  });

  it("draws on the empty canvas and keeps it", async () => {
    const r = await browser.run(async () => {
      await app.notes.ready;
      await app.commands.overview();
      const under = document.getElementById("canvasfox");
      const sheet = () => under.querySelector(".cv-sheet");
      const inked = () => sheet().getContext("2d").getImageData(0, 0, sheet().width, sheet().height).data.some(v => v > 0);
      const strokes = () => app.notes.inkRects().length;
      const drag = () => {
        mouse(under, "mousedown", 12, 90);
        mouse(under, "mousemove", 60, 130);
        mouse(under, "mouseup", 60, 130);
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
      drag();
      return { drawn, undone, redone: strokes(), off, panned: JSON.stringify(app.model.camera) !== camera };
    });
    assert.deepEqual(r, { drawn: [1, true, true, true], undone: [0, false], redone: 1, off: [false, true], panned: true });
    await browser.restart();
    const after = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      await app.notes.ready;
      const count = app.notes.inkRects().length;
      app.paint.setDrawing(true);
      await app.paint.act("act", "clear");
      app.paint.setDrawing(false);
      return [count, app.notes.inkRects().length];
    });
    assert.deepEqual(after, [1, 0]);
  });

  it("connects typing, colours and brushes", async () => {
    const r = await browser.run(async () => {
      await app.notes.ready;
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
      app.notes.begin(id, 10, 10, 0.5);
      app.notes.extend(110, 14, 0.5, true);
      app.notes.end();
      out.snapped = app.notes.get(id).strokes.at(-1).points.at(-1).slice(0, 2);
      key(view.el, "z", { ctrlKey: true });
      out.undoStroke = [app.notes.get(id).strokes.length, bar('[data-act="redo"]').disabled, bar('[data-act="clear"]').disabled];
      bar('[data-tool="text"]').click();
      out.backToText = [document.activeElement === view.text, pressed('[data-ink="#e5484d"]'), pressed('[data-size="8"]')];
      app.paint.setDrawing(true);
      out.sheet = [app.notes.active, brush().name, bar('[data-tool="text"]').getBoundingClientRect().width];
      app.paint.setDrawing(false);
      out.saved = JSON.parse(Services.prefs.getStringPref("canvasfox.brush")).pen;
      app.notes.remove(id);
      app.notes.remove(id);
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
      sheet: [null, "pen", 0],
      saved: { ink: "#0a84ff", size: 16 },
    });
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
    });
    await browser.restart();
    const r = await browser.run(async () => {
      await waitFor(() => app, "app ready");
      const tab = await waitFor(() => gBrowser.tabs.find(t => t.label === "Alpha"), "tab restored");
      app.render();
      const card = app.model.cards.get(app.tabs.idOf(tab));
      return { rect: [card.x, card.y, card.w, card.h].map(Math.round), zoom: card.zoom, group: tab.group?.label, all: app.cards.size === gBrowser.tabs.length };
    });
    assert.deepEqual(r, { rect: [1234, -567, 500, 333], zoom: 1.1, group: "Work", all: true });
  });
});
