const spots = (start, size) => [start, start + size / 2, start + size];

function nearest(moving, others, axis, size, reach) {
  let best = null;
  const mine = spots(moving[axis], moving[size]);
  for (const other of others) {
    for (const line of spots(other[axis], other[size])) {
      for (const own of mine) {
        const d = line - own;
        if (Math.abs(d) <= reach && (!best || Math.abs(d) < Math.abs(best.d))) {
          best = { d, line, other };
        }
      }
    }
  }
  return best;
}

export function snap(moving, others, reach) {
  const x = nearest(moving, others, "x", "w", reach);
  const y = nearest(moving, others, "y", "h", reach);
  const dx = x?.d ?? 0;
  const dy = y?.d ?? 0;
  const at = { ...moving, x: moving.x + dx, y: moving.y + dy };
  const guides = [];
  if (x) {
    const top = Math.min(at.y, x.other.y);
    guides.push({ x: x.line, y: top, w: 0, h: Math.max(at.y + at.h, x.other.y + x.other.h) - top });
  }
  if (y) {
    const left = Math.min(at.x, y.other.x);
    guides.push({ x: left, y: y.line, w: Math.max(at.x + at.w, y.other.x + y.other.w) - left, h: 0 });
  }
  return { dx, dy, guides };
}
