const MARK = "canvasfox_tabbar";
const HIDDEN = [
  ["sidebar.revamp", "setBoolPref", true],
  ["sidebar.verticalTabs", "setBoolPref", true],
  ["sidebar.visibility", "setStringPref", "hide-sidebar"],
];

export function applyTabBar(mode) {
  const hide = mode === "hide";
  if (hide) {
    for (const [name, set, value] of HIDDEN) {
      Services.prefs[set](name, value);
    }
  } else if (Services.prefs.getBoolPref(MARK, false)) {
    for (const [name] of HIDDEN) {
      Services.prefs.clearUserPref(name);
    }
  }
  Services.prefs.setBoolPref(MARK, hide);
}
