import { bounds, fit, zoomAt } from "../core/geometry.mjs";
import { animate } from "../core/spring.mjs";
import { atRest, centered, comfortable, focusCamera, further, holds, snapTarget, stepFactor } from "../core/view.mjs";
import { raise } from "../core/model.mjs";
import { clearTop, headroom } from "../core/toolbar.mjs";

const SETTLE_MS = 250;
const REST_MS = 500;
const ALONE = 0.6;

export function createCamera(app) {
  const { win, model, stage, tabs } = app;
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
  let running = null;
  let settling = 0;
  let wide = null;
  let came = null;
  let resting = 0;
  let aim = null;
  let pending = 0;

  const stop = () => {
    running?.cancel();
    running = null;
    aim = null;
  };

  const fly = to => {
    stop();
    aim = to;
    running = animate(win, model.camera, to, app.setCamera, { instant: reduced.matches, omega: 16 });
    return running.finished.then(landed => {
      aim = aim === to ? null : aim;
      if (landed) {
        app.land();
      }
      return landed;
    });
  };

  const rest = () => app.settings.zoom / 100;

  const clear = (cam, rect) => (rect ? clearTop(cam, rect, stage.size().h, headroom(app.settings)) : cam);

  const all = () => {
    const { w, h } = stage.size();
    const list = app.items.all();
    const alone = list.length === 1 && list[0].kind === "page";
    const box = bounds(list.map(i => i.rect));
    return alone ? camera.at(list[0].id) : clear(fit(box, w, h, 72, rest()), box);
  };

  const same = (a, b) => !!b && ["x", "y", "k"].every(key => a[key] === b[key]);
  const isAt = view => same(model.camera, view);

  const remember = () => {
    const from = aim ?? model.camera;
    const { x, y, k } = from;
    if (further(k, rest())) {
      came = same(from, wide) ? null : { view: { x, y, k }, known: new Set(model.cards.keys()) };
    }
  };

  const measure = id => {
    const { w, h } = stage.size();
    return [model.cards.get(id), w, h];
  };

  const enter = (id, k) => {
    raise(model, id);
    app.select(id);
    const flight = fly(camera.at(id, k));
    flight.then(landed => landed && win.document.activeElement === stage.under && !app.paint.drawing && tabs.focusPage());
    return flight;
  };

  const camera = {
    stop,
    track() {
      win.clearTimeout(resting);
      resting = win.setTimeout(remember, REST_MS);
    },
    fly,
    clear,
    set(value) {
      stop();
      app.setCamera(value);
    },
    move(value) {
      stop();
      model.camera = value;
      pending ||= win.requestAnimationFrame(() => {
        pending = 0;
        app.setCamera(model.camera);
      });
    },
    comfortable: id => model.cards.has(id) && comfortable(model.camera, ...measure(id)),
    at: (id, k = rest()) => clear(focusCamera(...measure(id), k), model.cards.get(id)),
    focus(id, k = atRest(model.camera.k, rest()) ?? rest()) {
      app.stacks.front(id);
      if (!model.cards.has(id)) {
        return Promise.resolve();
      }
      remember();
      return enter(id, k);
    },
    show(rect) {
      const { w, h } = stage.size();
      return rect ? fly(clear(fit(rect, w, h, 72, 1), rect)) : Promise.resolve();
    },
    overview() {
      stage.under.focus();
      wide = all();
      return fly(wide);
    },
    home() {
      wide = all();
      app.setCamera(wide);
    },
    atHome: () => isAt(wide),
    leave() {
      const id = tabs.selectedId();
      const card = model.cards.get(id);
      const { w, h } = stage.size();
      const { k } = model.camera;
      if (card && came?.known.has(id) && further(came.view.k, k) && holds(came.view, card, w, h)) {
        stage.under.focus();
        return fly(came.view);
      }
      if (!card || further(all().k, k)) {
        return camera.overview();
      }
      stage.under.focus();
      return fly(centered(card, w, h, rest() * ALONE));
    },
    toggle() {
      const { k } = aim ?? model.camera;
      const fits = all();
      const out = further(k, rest()) || (isAt(fits) && fits.k < rest() - 0.001);
      return out ? camera.focus(tabs.selectedId()) : camera.leave();
    },
    zoom(factor, point) {
      if (point && factor > 1) {
        const now = win.performance.now();
        const snapped = now < settling;
        const id = snapped ? null : snapTarget(model.camera, model.cards, point, factor);
        if (snapped || (id !== null && camera.at(id, 1).k > model.camera.k + 0.001)) {
          settling = now + SETTLE_MS;
          return snapped ? undefined : enter(id, 1);
        }
      }
      settling = 0;
      const { w, h } = stage.size();
      const at = point ?? { x: w / 2, y: h / 2 };
      const next = zoomAt(model.camera, at.x, at.y, point ? factor : stepFactor(model.camera.k, factor, rest()));
      if (point) {
        return camera.move(next);
      }
      const id = tabs.selectedId();
      const stepped = atRest(model.camera.k, rest()) && atRest(next.k, rest()) && camera.comfortable(id);
      return fly(stepped ? camera.at(id, next.k) : next);
    },
  };
  return camera;
}
