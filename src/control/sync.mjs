import { reopenBoard } from "../bridge/boards.mjs";
import { watchSettings } from "../bridge/settings.mjs";
import { headroom } from "../core/toolbar.mjs";
import { atRest, INTERACT_K } from "../core/view.mjs";

const FOLLOW_MS = 1500;

export function attachSync(app) {
  const { win, model, tabs, panels, camera, stage } = app;
  const { gBrowser } = win;
  let pressing = false;
  let followed = null;
  let aimed = null;

  const follow = (tab, id) => {
    if (tab.openerTab && tab.openerTab === followed?.tab && win.performance.now() <= followed.until) {
      followed = null;
    } else if (!app.settings.followTabs || !tab.openerTab?.selected) {
      return;
    }
    win.setTimeout(() => {
      app.render();
      camera.focus(id);
    });
  };

  tabs.subscribe({
    change(event, idOf) {
      app.schedule();
      if (event.type === "TabClose" && !event.detail?.adoptedBy) {
        app.ghosts.add(idOf(event.target), event.target);
      }
      if (event.type === "TabOpen") {
        follow(event.target, idOf(event.target));
      }
      if (event.type === "TabAttrModified" && event.detail?.changed?.includes("busy")) {
        const id = idOf(event.target);
        win.setTimeout(() => !app.live.has(id) && app.shoot(id), 500);
      }
    },
    select(event) {
      const fresh = !app.stacks.card(tabs.selectedId());
      app.render();
      const id = tabs.selectedId();
      const closing = event.detail?.previousTab?.closing;
      if (!app.quiet && (fresh || (closing ? app.browsing : !camera.comfortable(id)))) {
        aimed = id;
        camera.focus(id);
      }
    },
    restoring(id) {
      model.cards.delete(id);
      model.under.delete(id);
      app.schedule();
      if (aimed === id) {
        aimed = null;
        win.setTimeout(() => {
          app.render();
          camera.focus(id);
        });
      }
    },
  });

  const press = event => {
    const tab = panels.tabFor(panels.locate(event).target);
    if (tab) {
      const newTabClick = event.button === 0 && (event.ctrlKey || event.metaKey) && !event.shiftKey;
      followed = newTabClick ? { tab, until: Infinity } : null;
      pressing = true;
      app.select(tabs.idOf(tab));
    }
  };
  gBrowser.tabpanels.addEventListener("mousedown", press, true);
  gBrowser.tabpanels.addEventListener("FullZoomChange", app.schedule, true);
  win.addEventListener(
    "mouseup",
    () => {
      pressing = false;
      if (followed) {
        followed.until = Math.min(followed.until, win.performance.now() + FOLLOW_MS);
      }
    },
    true
  );

  gBrowser.tabpanels.addEventListener(
    "focus",
    event => {
      const tab = panels.tabFor(event.target);
      if (!tab) {
        return;
      }
      const id = tabs.idOf(tab);
      if (tab !== gBrowser.selectedTab) {
        app.select(id);
      } else if (!app.quiet && !pressing && !(app.settings.farClick && model.camera.k < INTERACT_K) && !camera.comfortable(id)) {
        camera.focus(id);
      }
    },
    true
  );

  const resize = () => {
    if (!stage.host.getBoundingClientRect().width || win.document.fullscreenElement) {
      return;
    }
    stage.refit();
    const rest = atRest(model.camera.k, app.settings.zoom / 100);
    const home = camera.atHome();
    const refitted = app.items.refit(app.defaultSize());
    if (home && !rest) {
      camera.home();
    } else if (refitted || home) {
      const id = tabs.selectedId();
      if (rest || !camera.comfortable(id)) {
        app.setCamera(camera.at(id, rest ?? undefined));
      }
    }
    app.schedule();
  };
  win.addEventListener("SSWindowRestored", () => {
    if (app.settings.loadAll) {
      tabs.loadAll();
    }
    const board = reopenBoard(win, app.notes.board);
    if (board) {
      app.notes.setBoard(board);
    }
  });
  new win.ResizeObserver(resize).observe(stage.host);

  watchSettings(win, next => {
    const { zoom, channel } = app.settings;
    const moved = headroom(next) !== headroom(app.settings);
    const home = moved && camera.atHome();
    app.settings = next;
    if (next.channel !== channel) {
      app.commands.checkUpdates();
    }
    stage.panel.update(next);
    app.schedule();
    if (!next.ghost) {
      app.ghosts.clear();
    }
    app.applyTabBar();
    stage.setLook(next);
    if (next.zoom !== zoom) {
      app.rest = next.zoom / 100;
    }
    const rest = atRest(model.camera.k, zoom / 100);
    if (next.zoom !== zoom && rest) {
      camera.focus(tabs.selectedId(), next.zoom / 100);
    } else if (moved && rest) {
      camera.focus(tabs.selectedId(), rest);
    } else if (home) {
      camera.home();
    } else {
      app.setCamera(model.camera);
    }
  });
}
