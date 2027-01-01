const TIED = "canvasfox_shortcut";
const FOLDERS = { Programs: "Progs", Desktop: "Desk" };

const inside = (dir, ...names) => {
  const file = dir.clone();
  names.forEach(name => file.append(name));
  return file;
};

export async function tieShortcuts(home = Services.dirsvc.get("GreD", Ci.nsIFile).parent, name = "Canvasfox.lnk") {
  if (!Ci.nsIWindowsShellService) {
    return [];
  }
  const [icon, profile] = [inside(home, "Canvasfox.ico"), inside(home, "Profile")];
  const found = Object.keys(FOLDERS).filter(folder => inside(Services.dirsvc.get(FOLDERS[folder], Ci.nsIFile), name).exists());
  if (!found.includes("Programs") || !icon.exists() || !profile.exists()) {
    return [];
  }
  const shell = Cc["@mozilla.org/browser/shell-service;1"].getService(Ci.nsIWindowsShellService);
  const id = Cc["@mozilla.org/windows-taskbar;1"].getService(Ci.nsIWinTaskbar).defaultGroupId;
  const mark = () => `${id} ${inside(Services.dirsvc.get(FOLDERS.Programs, Ci.nsIFile), name).lastModifiedTime}`;
  if (Services.prefs.getStringPref(TIED, "") === mark()) {
    return [];
  }
  for (const folder of found) {
    await shell.createShortcut(Services.dirsvc.get("XREExeF", Ci.nsIFile), ["-profile", profile.path], "Canvasfox", icon, 0, id, folder, name);
  }
  Services.prefs.setStringPref(TIED, mark());
  return found;
}
