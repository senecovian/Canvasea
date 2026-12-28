const { SessionStore } = ChromeUtils.importESModule(
  "moz-src:///browser/components/sessionstore/SessionStore.sys.mjs"
);

const KEY = "canvasea";

const parse = text => {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

const round = obj => JSON.stringify(obj, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v));

export const loadRect = tab => parse(SessionStore.getCustomTabValue(tab, KEY));

export const saveRect = (tab, { x, y, w, h, uid, from, fit }) =>
  SessionStore.setCustomTabValue(tab, KEY, round({ x, y, w, h, uid, from, fit }));

export const loadCamera = win => parse(SessionStore.getCustomWindowValue(win, KEY));

export const saveCamera = (win, camera) => SessionStore.setCustomWindowValue(win, KEY, round(camera));

export const restored = () => SessionStore.promiseAllWindowsRestored;
