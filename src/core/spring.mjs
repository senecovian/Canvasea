export function springAt(t, from, to, v0, omega) {
  const d = from - to;
  const b = v0 + omega * d;
  const e = Math.exp(-omega * t);
  return { x: to + (d + b * t) * e, v: (v0 - omega * b * t) * e };
}

export function animate(win, from, to, onFrame, { omega = 18, instant = false } = {}) {
  const keys = Object.keys(to);
  let frame = 0;
  let done;
  const finished = new Promise(resolve => (done = resolve));
  const settle = completed => {
    win.cancelAnimationFrame(frame);
    done(completed);
  };
  if (instant) {
    onFrame({ ...to });
    done(true);
    return { finished, cancel() {} };
  }
  let start = null;
  const tick = now => {
    start ??= now;
    const t = (now - start) / 1000;
    const value = {};
    for (const key of keys) {
      value[key] = springAt(t, from[key], to[key], 0, omega).x;
    }
    if (t * omega > 9) {
      onFrame({ ...to });
      done(true);
      return;
    }
    onFrame(value);
    frame = win.requestAnimationFrame(tick);
  };
  frame = win.requestAnimationFrame(tick);
  return { finished, cancel: () => settle(false) };
}
