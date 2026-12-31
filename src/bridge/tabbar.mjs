const LEGACY = "canvasfox_tabbar";
const HIDDEN = [
  ["sidebar.revamp", "Bool", true],
  ["sidebar.verticalTabs", "Bool", true],
  ["sidebar.visibility", "String", "hide-sidebar"],
];
const usual = new Map();

export function applyTabBar(mode) {
  const { prefs } = Services;
  if (prefs.getBoolPref(LEGACY, false)) {
    HIDDEN.forEach(([name]) => prefs.clearUserPref(name));
  }
  prefs.clearUserPref(LEGACY);
  const hide = mode === "hide";
  if (hide === usual.size > 0) {
    return;
  }
  const defaults = prefs.getDefaultBranch(null);
  for (const [name, kind, value] of HIDDEN) {
    if (hide) {
      usual.set(name, defaults[`get${kind}Pref`](name));
      defaults[`set${kind}Pref`](name, value);
      prefs.lockPref(name);
    } else {
      prefs.unlockPref(name);
      defaults[`set${kind}Pref`](name, usual.get(name));
      usual.delete(name);
    }
  }
}
