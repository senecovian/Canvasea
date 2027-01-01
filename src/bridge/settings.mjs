import { parseKeys } from "../core/keys.mjs";
import { SETTINGS, valid } from "../core/settings.mjs";

const PREFIX = "canvasfox.";
const HINT = "canvasfox_hint";
const KEYS = "canvasfox_keys";
const KIND = { number: "Int", boolean: "Bool", string: "String" };

export const loadSettings = () =>
  Object.fromEntries(
    SETTINGS.map(({ key, fallback }) => [
      key,
      valid(key, Services.prefs[`get${KIND[typeof fallback]}Pref`](PREFIX + key, fallback)),
    ])
  );

export const saveSetting = (key, value) => Services.prefs[`set${KIND[typeof value]}Pref`](PREFIX + key, value);

export const resetSettings = () => SETTINGS.filter(({ key }) => key !== "updateMode" && key !== "channel").forEach(({ key }) => Services.prefs.clearUserPref(PREFIX + key));

function watch(win, branch, changed) {
  Services.prefs.addObserver(branch, changed);
  win.addEventListener("unload", () => Services.prefs.removeObserver(branch, changed), { once: true });
}

export const watchSettings = (win, changed) =>
  watch(win, PREFIX, (subject, topic, name) => SETTINGS.some(({ key }) => PREFIX + key === name) && changed(loadSettings()));

export const loadKeys = () => parseKeys(Services.prefs.getStringPref(KEYS, "{}"));
export const saveKeys = keys => Services.prefs.setStringPref(KEYS, JSON.stringify(keys));
export const watchKeys = (win, changed) => watch(win, KEYS, () => changed());

export const loadHint = () => Services.prefs.getIntPref(HINT, 0);

export const saveHint = step => Services.prefs.setIntPref(HINT, step);
