const EDGE = 2;
const INSET = 4;
export const RETRY_MS = 40;
const EXPIRE_MS = 250;
const PAN_EDGE = 36;
const PAN_SPEED = 1.2;
const RAMP_MS = 900;
const TOP_BOOST = 3;
const OUT_SLACK = 24;
const OUT_DEPTH = 240;

const past = (v, lo, hi) => (v <= lo + EDGE ? hi - EDGE - INSET : v >= hi - 1 - EDGE ? lo + EDGE + INSET : v);
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const wrapPoint = ({ x, y }, box) => ({ x: past(x, box.left, box.right), y: past(y, box.top, box.bottom) });

const push = (v, from, lo, hi) => {
  const depth = v > from ? v - (hi - PAN_EDGE) : v < from ? lo + PAN_EDGE - v : 0;
  return depth > 0 ? Math.sign(v - from) * Math.min(1, depth / PAN_EDGE) * PAN_SPEED : 0;
};

export const edgePush = (point, from, box) => ({ x: push(point.x, from.x, box.left, box.right), y: push(point.y, from.y, box.top, box.bottom) });

const leaving = (lo, size, d, view) => {
  const depth = (d > 0 ? lo + size + d - Math.max(view, lo + size) : d < 0 ? Math.min(0, lo) - lo - d : 0) - OUT_SLACK;
  return depth > 0 ? Math.sign(d) * Math.min(1, depth / OUT_DEPTH) * PAN_SPEED : 0;
};

export const leavePush = (area, dx, dy, view) => ({ x: leaving(area.x, area.w, dx, view.width), y: leaving(area.y, area.h, dy, view.height) });

export const strongest = (a, b) => ({ x: Math.abs(a.x) >= Math.abs(b.x) ? a.x : b.x, y: Math.abs(a.y) >= Math.abs(b.y) ? a.y : b.y });

export const panBoost = held => 1 + Math.min(1, held / RAMP_MS) * (TOP_BOOST - 1);

export function createWrap(x, y) {
  const offset = { x: 0, y: 0 };
  let jump = null;
  return {
    pending: () => !!jump,
    delta(point, now) {
      if (jump && apart(point, jump.to) < apart(point, jump.from)) {
        offset.x += jump.from.x - jump.to.x;
        offset.y += jump.from.y - jump.to.y;
        jump = null;
      } else if (jump && now - jump.at > EXPIRE_MS) {
        jump = null;
      }
      return { dx: point.x - x + offset.x, dy: point.y - y + offset.y };
    },
    aim(point, box, now) {
      const to = wrapPoint(point, box);
      if ((jump && now - jump.at < RETRY_MS) || (to.x === point.x && to.y === point.y)) {
        return null;
      }
      jump = { from: point, to, at: now };
      return to;
    },
  };
}
