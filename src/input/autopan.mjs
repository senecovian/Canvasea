import { edgePush, leavePush, panBoost, strongest } from "../core/wrap.mjs";

const MAX_MS = 50;

export const follow = ({ move, last, pan }) => move(last.dx + (pan?.shift.x ?? 0), last.dy + (pan?.shift.y ?? 0), last.event);

export function createAutopan(app, follow) {
  const { win, model, stage, camera } = app;
  const shift = { x: 0, y: 0 };
  let push = { x: 0, y: 0 };
  let frame = 0;
  let then = 0;
  let held = 0;

  const stop = () => {
    win.cancelAnimationFrame(frame);
    frame = 0;
    held = 0;
  };

  const tick = now => {
    const ms = Math.min(MAX_MS, Math.max(0, now - then));
    then = now;
    held += ms;
    const x = push.x * ms * panBoost(held);
    const y = push.y * ms * panBoost(held);
    shift.x += x;
    shift.y += y;
    camera.set({ ...model.camera, x: model.camera.x - x, y: model.camera.y - y });
    follow();
    frame = win.requestAnimationFrame(tick);
  };

  return {
    shift,
    stop,
    aim(point, from) {
      const box = stage.host.getBoundingClientRect();
      push = edgePush(point, from, box);
      if (from.area) {
        push = strongest(push, leavePush(from.area, point.x - from.x, point.y - from.y, box));
      }
      if (!push.x && !push.y) {
        stop();
      } else if (!frame) {
        then = win.performance.now();
        frame = win.requestAnimationFrame(tick);
      }
    },
  };
}
