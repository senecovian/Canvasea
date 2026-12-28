import { bounds, fit, zoomAt } from "./core/geometry.mjs";
import { animate } from "./core/spring.mjs";
import { comfortable, focusCamera, homeCamera } from "./core/view.mjs";
import { raise } from "./core/model.mjs";

export function createCamera(app) {
  const { win, model, stage, tabs } = app;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let running = null;
  let back = null;

  const stop = () => {
    running?.cancel();
    running = null;
  };

  const fly = to => {
    stop();
    running = animate(win, model.camera, to, app.setCamera, { instant: reduced.matches, omega: 16 });
    return running.finished.then(done => done && app.saveCameraSoon());
  };

  const measure = id => {
    const { w, h } = stage.size();
    return [model.cards.get(id), w, h];
  };

  const camera = {
    stop,
    fly,
    set(value) {
      stop();
      app.setCamera(value);
      app.saveCameraSoon();
    },
    comfortable: id => model.cards.has(id) && comfortable(model.camera, ...measure(id)),
    home: id => homeCamera(...measure(id)),
    focus(id) {
      if (!model.cards.has(id)) {
        return Promise.resolve();
      }
      raise(model, id);
      app.select(id);
      return fly(focusCamera(...measure(id)));
    },
    overview() {
      const { w, h } = stage.size();
      return fly(fit(bounds([...model.cards.values()]), w, h, 72, 1));
    },
    toggle() {
      if (back !== null && model.camera.k === back) {
        back = null;
        return camera.focus(tabs.selectedId());
      }
      const { w, h } = stage.size();
      back = fit(bounds([...model.cards.values()]), w, h, 72, 1).k;
      return camera.overview();
    },
    zoom(factor, point) {
      const { w, h } = stage.size();
      const at = point ?? { x: w / 2, y: h / 2 };
      const next = zoomAt(model.camera, at.x, at.y, factor);
      return point ? camera.set(next) : fly(next);
    },
  };
  return camera;
}
