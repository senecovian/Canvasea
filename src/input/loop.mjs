import { warpCursor } from "../bridge/cursor.mjs";
import { createWrap, RETRY_MS } from "../core/wrap.mjs";

export function createLoop(app, x, y) {
  const { win, stage } = app;
  const wrap = createWrap(x, y);
  let timer = 0;
  const stop = () => win.clearTimeout(timer);

  return {
    delta: wrap.delta,
    stop,
    aim(point, now) {
      const to = wrap.aim(point, stage.host.getBoundingClientRect(), now);
      if (to) {
        stop();
        warpCursor(win, to);
        timer = win.setTimeout(() => wrap.pending() && warpCursor(win, to), RETRY_MS);
      }
    },
  };
}
