import { createModel, raise } from "./core/model.mjs";
import { CARD } from "./core/layout.mjs";
import { browsing, restZoom } from "./core/view.mjs";
import { createTabs } from "./bridge/tabs.mjs";
import { createPanels } from "./bridge/panels.mjs";
import { restored, saveRect } from "./bridge/persist.mjs";
import { createCalm } from "./bridge/styles.mjs";
import { applyTabBar } from "./bridge/tabbar.mjs";
import { hookZoom } from "./bridge/zoom.mjs";
import { watchSources } from "./bridge/source.mjs";
import { loadKeys, loadSettings, watchKeys } from "./bridge/settings.mjs";
import { keymap, keysOf } from "./core/keys.mjs";
import { createStage } from "./view/stage.mjs";
import { createCamera } from "./control/camera.mjs";
import { createCommands } from "./control/commands.mjs";
import { createFind } from "./control/find.mjs";
import { createGhosts } from "./control/ghosts.mjs";
import { createHints } from "./control/hints.mjs";
import { createHistory } from "./control/history.mjs";
import { createInk } from "./control/ink.mjs";
import { createItems } from "./control/items.mjs";
import { createMenu } from "./control/menu.mjs";
import { createNotes } from "./control/notes.mjs";
import { createPaint } from "./control/paint.mjs";
import { createRender } from "./control/render.mjs";
import { attachSync } from "./control/sync.mjs";
import { attachPointer } from "./input/pointer.mjs";
import { attachHold } from "./input/hold.mjs";
import { attachWheel } from "./input/wheel.mjs";
import { attachKeys } from "./input/keys.mjs";
import { attachNotes } from "./input/notes.mjs";
import { attachSheet } from "./input/sheet.mjs";
import { attachPopups } from "./input/popups.mjs";
import { attachDrop } from "./input/drop.mjs";

const GLIDE_MS = 260;

export function createApp(win, board) {
  const app = {
    win,
    model: createModel(),
    settings: loadSettings(),
    tabs: createTabs(win),
    panels: createPanels(win),
    stage: createStage(win.document, win.gBrowser.tabbox),
    cards: new Map(),
    groups: new Map(),
    live: new Set(),
    list: [],
    quiet: false,
    steady: false,
    browsing: true,
    rest: 1,
    anchor: null,
  };
  const { model, tabs, stage } = app;
  app.sources = watchSources(win, tabs.idOf);
  app.rest = app.settings.zoom / 100;
  app.applyTabBar = () => {
    applyTabBar(app.settings.tabs);
    stage.setTabBar(app.settings.tabs);
  };
  app.applyTabBar();

  app.defaultSize = () => {
    const { w, h } = stage.size();
    return { w: Math.max(CARD.minW, Math.round(w)), h: Math.max(CARD.minH, Math.round(h)) };
  };

  app.save = ids => {
    for (const id of ids) {
      const tab = tabs.get(id);
      if (tab) {
        saveRect(tab, model.cards.get(id));
      }
    }
  };

  const calm = createCalm(win);
  app.setCamera = camera => {
    if (app.settings.backdrop === "theme") {
      calm();
    }
    model.camera = camera;
    app.rest = restZoom(camera.k, app.settings.zoom / 100, app.rest);
    const id = tabs.selectedId();
    app.browsing = browsing(camera.k, model.cards.has(id) ? app.camera.at(id).k : app.settings.zoom / 100);
    stage.setCamera(camera, app.settings.toolbar, app.browsing);
    app.layout();
    app.hint?.();
    app.camera?.track();
  };

  let glided = 0;
  app.glide = change => {
    win.clearTimeout(glided);
    stage.host.classList.add("cv-settling");
    change();
    glided = win.setTimeout(() => stage.host.classList.remove("cv-settling"), GLIDE_MS);
  };

  app.select = id => {
    raise(model, id);
    app.quiet = true;
    tabs.select(id);
    app.quiet = false;
    app.schedule();
  };

  createRender(app);
  app.ghosts = createGhosts(app);
  app.camera = createCamera(app);
  app.notes = createNotes(app, board);
  app.ink = createInk(app);
  app.items = createItems(app);
  app.history = createHistory(app);
  app.paint = createPaint(app);
  app.commands = createCommands(app);
  app.find = createFind(app);
  app.zoomPage = hookZoom(win, (tab, step) => app.commands.pageZoom(tabs.idOf(tab), step));
  attachSync(app);
  attachPointer(app);
  app.menu = createMenu(app);
  attachWheel(app);
  attachPopups(app);
  attachKeys(app);
  attachNotes(app);
  attachSheet(app);
  attachDrop(app);
  attachHold(app);
  stage.panel.update(app.settings);
  stage.setLook(app.settings);
  app.applyKeys = () => {
    app.keymap = keymap(loadKeys());
    stage.help.update(app.keymap);
    stage.hud.setKeys(id => keysOf(app.keymap, id)[0]);
  };
  app.applyKeys();
  watchKeys(win, app.applyKeys);

  app.render();
  app.hint = createHints(app);
  app.camera.home();
  restored().then(() => {
    if (app.camera.atHome()) {
      app.render();
      app.camera.home();
    }
  });
  return app;
}
