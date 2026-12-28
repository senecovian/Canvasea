import { bounds, fill, fit, intersects, toWorld } from "./core/geometry.mjs";
import { CARD } from "./core/layout.mjs";
import { animate } from "./core/spring.mjs";
import { raise } from "./core/model.mjs";
import { loadCamera, saveCamera } from "./bridge/persist.mjs";

const body = card => ({ x: card.x, y: card.y + CARD.head, w: card.w, h: card.h - CARD.head });

export function createTransition(app) {
  const { win, model, stage, tabs } = app;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let running = null;
  let seq = 0;

  const sleep = ms => new Promise(resolve => win.setTimeout(resolve, ms));
  const shoot = id => Promise.race([app.refresh(id, stage.size().w), sleep(150)]);

  const stop = () => {
    running?.cancel();
    running = null;
  };

  const move = to => {
    stop();
    running = animate(win, model.camera, to, app.setCamera, { instant: reduced.matches });
    return running.finished;
  };

  const overview = current => {
    const { w, h } = stage.size();
    const camera = model.home ?? loadCamera(win) ?? fit(bounds([...model.cards.values()]), w, h, 96, 0.8);
    const card = model.cards.get(current);
    const view = { ...toWorld(camera, 0, 0), w: w / camera.k, h: h / camera.k };
    if (!card || intersects(view, card)) {
      return camera;
    }
    return {
      k: camera.k,
      x: w / 2 - (card.x + card.w / 2) * camera.k,
      y: h / 2 - (card.y + card.h / 2) * camera.k,
    };
  };

  return {
    stop,
    move,
    async open() {
      if (app.state === "open" || app.state === "opening") {
        return;
      }
      const token = ++seq;
      app.state = "opening";
      app.render();
      const current = tabs.selectedId();
      raise(model, current);
      app.render();
      await shoot(current);
      if (token !== seq) {
        return;
      }
      stage.show();
      const { w, h } = stage.size();
      const target = overview(current);
      app.setCamera(fill(body(model.cards.get(current)), w, h));
      stage.root.focus();
      await move(target);
      if (token !== seq) {
        return;
      }
      app.state = "open";
      for (const id of app.cards.keys()) {
        app.refresh(id);
      }
    },
    async close(id) {
      if (app.state === "closed" || app.state === "closing") {
        tabs.select(id);
        return;
      }
      const token = ++seq;
      if (app.state === "open") {
        model.home = model.camera;
        saveCamera(win, model.camera);
      }
      app.state = "closing";
      app.guard = true;
      tabs.select(id);
      app.guard = false;
      model.selection.clear();
      raise(model, id);
      app.render();
      stage.root.classList.add("cv-leaving");
      await shoot(id);
      if (token !== seq) {
        return;
      }
      const { w, h } = stage.size();
      await move(fill(body(model.cards.get(id)), w, h));
      if (token !== seq) {
        return;
      }
      stage.root.classList.add("cv-gone");
      await sleep(reduced.matches ? 0 : 140);
      if (token !== seq) {
        return;
      }
      const hadFocus = stage.root.contains(win.document.activeElement);
      stage.hide();
      app.state = "closed";
      if (hadFocus) {
        win.gBrowser.selectedBrowser.focus();
      }
    },
  };
}
