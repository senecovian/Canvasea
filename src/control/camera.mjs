import { bounds, fit, zoomAt } from "../core/geometry.mjs";
import { animate } from "../core/spring.mjs";
import { comfortable, focusCamera, snapTarget } from "../core/view.mjs";
import { raise } from "../core/model.mjs";

const SETTLE_MS = 250;

export function createCamera(app) {
  const { win, model, stage, tabs } = app;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let running = null;
  let back = null;
  let settling = 0;
  let homed = null;

  const stop = () => {
    running?.cancel();
    running = null;
  };

  const fly = to => {
    stop();
    running = animate(win, model.camera, to, app.setCamera, { instant: reduced.matches, omega: 16 });
    return running.finished;
  };

  const everything = () => bounds(app.items.all().map(i => i.rect));

  const all = () => {
    const { w, h } = stage.size();
    return fit(everything(), w, h, 72, 1);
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
    },
    comfortable: id => model.cards.has(id) && comfortable(model.camera, ...measure(id)),
    at: (id, k = app.settings.zoom / 100) => focusCamera(...measure(id), k),
    focus(id, k) {
      if (!model.cards.has(id)) {
        return Promise.resolve();
      }
      raise(model, id);
      app.select(id);
      const flight = fly(camera.at(id, k));
      flight.then(landed => landed && win.document.activeElement === stage.under && !app.paint.drawing && tabs.focusPage());
      return flight;
    },
    show(rect) {
      const { w, h } = stage.size();
      return rect ? fly(fit(rect, w, h, 72, 1)) : Promise.resolve();
    },
    overview() {
      stage.under.focus();
      return fly(all());
    },
    home() {
      homed = all();
      back = homed.k;
      app.setCamera(homed);
    },
    atHome: () => model.camera === homed,
    toggle() {
      if (back !== null && model.camera.k === back) {
        back = null;
        return camera.focus(tabs.selectedId());
      }
      back = all().k;
      return camera.overview();
    },
    zoom(factor, point) {
      if (point && factor > 1) {
        const now = win.performance.now();
        const snapped = now < settling;
        const id = snapped ? null : snapTarget(model.camera, model.cards, point, factor);
        if (snapped || (id !== null && camera.at(id, 1).k > model.camera.k + 0.001)) {
          settling = now + SETTLE_MS;
          return snapped ? undefined : camera.focus(id, 1);
        }
      }
      settling = 0;
      const { w, h } = stage.size();
      const at = point ?? { x: w / 2, y: h / 2 };
      const next = zoomAt(model.camera, at.x, at.y, factor);
      return point ? camera.set(next) : fly(next);
    },
  };
  return camera;
}
