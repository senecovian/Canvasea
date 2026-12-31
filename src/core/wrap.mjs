const EDGE = 2;
const INSET = 4;
const EXPIRE_MS = 250;

const past = (v, lo, hi) => (v <= lo + EDGE ? hi - EDGE - INSET : v >= hi - 1 - EDGE ? lo + EDGE + INSET : v);
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const wrapPoint = ({ x, y }, box) => ({ x: past(x, box.left, box.right), y: past(y, box.top, box.bottom) });

export function createWrap(x, y) {
  const offset = { x: 0, y: 0 };
  let jump = null;
  return {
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
      if (jump || (to.x === point.x && to.y === point.y)) {
        return null;
      }
      jump = { from: point, to, at: now };
      return to;
    },
  };
}
