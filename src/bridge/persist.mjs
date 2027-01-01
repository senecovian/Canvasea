const { SessionStore } = ChromeUtils.importESModule(
  "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs"
);

const KEY = "canvasfox";
const OLD_KEY = "canvasea";

const parse = text => {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

const round = obj => JSON.stringify(obj, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v));

export const loadRect = tab => parse(SessionStore.getCustomTabValue(tab, KEY) || SessionStore.getCustomTabValue(tab, OLD_KEY));

export const saveRect = (tab, { x, y, w, h, uid, from, via, why, fit, zoom, stack }) =>
  SessionStore.setCustomTabValue(tab, KEY, round({ x, y, w, h, uid, from, via, why, fit, zoom, stack }));

export const isCard = (extData, uid) => parse(extData?.[KEY])?.uid === uid;

export const restored = () => SessionStore.promiseAllWindowsRestored;
