import { SETTINGS, valid } from "../core/settings.mjs";

const PREFIX = "canvasfox.";
const HINT = "canvasfox_hint";
const KIND = { number: "Int", boolean: "Bool", string: "String" };

export const loadSettings = () =>
  Object.fromEntries(
    SETTINGS.map(({ key, fallback }) => [
      key,
      valid(key, Services.prefs[`get${KIND[typeof fallback]}Pref`](PREFIX + key, fallback)),
    ])
  );

export const saveSetting = (key, value) => Services.prefs[`set${KIND[typeof value]}Pref`](PREFIX + key, value);

export function watchSettings(win, changed) {
  const observer = () => changed(loadSettings());
  Services.prefs.addObserver(PREFIX, observer);
  win.addEventListener("unload", () => Services.prefs.removeObserver(PREFIX, observer), { once: true });
}

export const loadHint = () => Services.prefs.getIntPref(HINT, 0);

export const saveHint = step => Services.prefs.setIntPref(HINT, step);
