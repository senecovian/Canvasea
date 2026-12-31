import { edgePush, leavePush, MOVE_BOOST, pace, panBoost, strongest } from "../core/wrap.mjs";

const MAX_MS = 50;
const EASE_MS = 110;
const STILL = 0.02;

export const follow = ({ move, last, pan }) => move(last.dx + (pan?.shift.x ?? 0), last.dy + (pan?.shift.y ?? 0), last.event, !!pan?.active);

export function createAutopan(app, follow) {
  const { win, model, stage } = app;
  const shift = { x: 0, y: 0 };
  let push = { x: 0, y: 0 };
  let speed = { x: 0, y: 0 };
  let boost;
  let frame = 0;
  let then = 0;
  let held = 0;

  const stop = () => {
    win.cancelAnimationFrame(frame);
    frame = 0;
    held = 0;
    speed = { x: 0, y: 0 };
    if (app.steady) {
      app.steady = false;
      app.schedule();
    }
  };

  const tick = now => {
    const ms = Math.min(MAX_MS, Math.max(0, now - then));
    then = now;
    const pushed = push.x || push.y;
    held = pushed ? held + ms : 0;
    const gain = panBoost(held, boost);
    const ease = 1 - Math.exp(-ms / EASE_MS);
    speed = { x: speed.x + (push.x * gain - speed.x) * ease, y: speed.y + (push.y * gain - speed.y) * ease };
    if (!pushed && Math.hypot(speed.x, speed.y) < STILL) {
      follow();
      stop();
      return;
    }
    const x = speed.x * ms;
    const y = speed.y * ms;
    shift.x += x;
    shift.y += y;
    model.camera = { ...model.camera, x: model.camera.x - x, y: model.camera.y - y };
    follow();
    app.setCamera(model.camera);
    frame = win.requestAnimationFrame(tick);
  };

  return {
    shift,
    get active() {
      return !!frame;
    },
    end() {
      if (frame) {
        follow();
      }
      stop();
    },
    aim(point, from) {
      const box = stage.host.getBoundingClientRect();
      const edge = edgePush(point, from, box);
      push = pace(from.area ? strongest(edge, leavePush(from.area, point.x - from.x, point.y - from.y, box)) : edge);
      boost = from.area ? MOVE_BOOST : undefined;
      if (!frame && (push.x || push.y)) {
        app.steady = true;
        then = win.performance.now();
        frame = win.requestAnimationFrame(tick);
      }
    },
  };
}
