import { refit } from "./core/layout.mjs";

export function attachSync(app) {
  const { win, model, tabs, panels, camera, stage } = app;
  const { gBrowser } = win;
  let pressing = false;

  tabs.subscribe({
    change(event, idOf) {
      app.schedule();
      if (event.type === "TabAttrModified" && event.detail?.changed?.includes("busy")) {
        const id = idOf(event.target);
        win.setTimeout(() => !app.live.has(id) && app.shoot(id), 500);
      }
    },
    select(event) {
      const fresh = !app.cards.has(tabs.selectedId());
      app.render();
      const id = tabs.selectedId();
      if (!app.quiet && !event.detail?.previousTab?.closing && (fresh || !camera.comfortable(id))) {
        camera.focus(id);
      }
    },
    restoring(id) {
      model.cards.delete(id);
      app.schedule();
    },
  });

  const press = event => {
    const tab = panels.tabFor(event.target);
    if (tab) {
      pressing = true;
      app.select(tabs.idOf(tab));
    }
  };
  gBrowser.tabpanels.addEventListener("mousedown", press, true);
  win.addEventListener("mouseup", () => (pressing = false), true);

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
      } else if (!pressing && !camera.comfortable(id)) {
        camera.focus(id);
      }
    },
    true
  );

  const resize = () => {
    if (!stage.host.getBoundingClientRect().width || win.document.fullscreenElement) {
      return;
    }
    const full = Math.abs(model.camera.k - 1) < 0.001;
    if (refit([...model.cards.values()], app.defaultSize())) {
      app.save([...model.cards.keys()]);
      const id = tabs.selectedId();
      if (full || !camera.comfortable(id)) {
        app.setCamera(camera.home(id));
        if (full) {
          camera.focus(id);
        }
      }
    }
    app.schedule();
  };
  new win.ResizeObserver(resize).observe(stage.host);
}
