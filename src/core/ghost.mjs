export const isBlankPage = url => /^about:(blank|newtab|home|privatebrowsing)/.test(url);

const SIDE = 180;
const TOP = 60;
const BOTTOM = 96;

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

export function promptSpot(box, vw, vh, bar = 0) {
  const left = Math.max(0, box.x);
  const right = Math.min(vw, box.x + box.w);
  const top = Math.max(0, box.y);
  const bottom = Math.min(vh, box.y + box.h);
  const away = right <= left || bottom <= top;
  const x = away ? box.x + box.w / 2 : (left + right) / 2;
  const y = away ? box.y + box.h / 2 : (top + bottom) / 2;
  return { x: clamp(x, SIDE, vw - SIDE), y: clamp(y, bar ? bar + 40 : TOP, vh - (bar ? TOP : BOTTOM)), away };
}
