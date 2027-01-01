import { isCard } from "./persist.mjs";

export const GROUP_COLORS = ["blue", "purple", "pink", "red", "orange", "yellow", "green", "cyan", "gray"];

const CHANGE_EVENTS = [
  "TabOpen",
  "TabClose",
  "TabMove",
  "TabGrouped",
  "TabUngrouped",
  "TabGroupCreate",
  "TabGroupUpdate",
  "TabGroupRemoved",
  "TabPinned",
  "TabUnpinned",
  "TabHide",
  "TabShow",
  "TabAttrModified",
  "SSTabRestored",
];

const { SessionStore } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStore.sys.mjs");

const LOAD_GAP_MS = 150;

export function createTabs(win) {
  const ids = new WeakMap();
  const byId = new Map();
  let seq = 0;

  const idOf = tab => {
    if (!ids.has(tab)) {
      ids.set(tab, ++seq);
      byId.set(seq, tab);
    }
    return ids.get(tab);
  };
  const live = tab => tab && !tab.closing && !tab.hidden;
  const get = id => {
    const tab = byId.get(id);
    return live(tab) ? tab : null;
  };
  const all = () => win.gBrowser.tabs.filter(live);
  const groupById = id => win.gBrowser.tabGroups.find(g => g.id === id);
  const groupable = tab => tab && !tab.pinned && !tab.splitview;

  return {
    idOf,
    get,
    selectedId: () => idOf(win.gBrowser.selectedTab),
    list: () =>
      all().map(tab => ({
        id: idOf(tab),
        tab,
        title: tab.label,
        icon: tab.getAttribute("image"),
        url: tab.linkedBrowser.currentURI?.spec ?? "",
        busy: tab.hasAttribute("busy"),
        canBack: !!tab.linkedBrowser.canGoBack,
        canForward: !!tab.linkedBrowser.canGoForward,
        current: tab.selected,
        opener: tab.openerTab && live(tab.openerTab) ? idOf(tab.openerTab) : null,
        group: tab.group?.id ?? null,
      })),
    groups: () =>
      win.gBrowser.tabGroups.map(g => ({
        id: g.id,
        label: g.label,
        color: g.color,
        members: g.tabs.filter(live).map(idOf),
      })),
    select(id) {
      const tab = get(id);
      if (tab) {
        win.gBrowser.selectedTab = tab;
      }
    },
    unloaded: () => all().filter(t => t.hasAttribute("pending")),
    loadAll() {
      this.unloaded().forEach((tab, i) => win.setTimeout(() => {
        if (live(tab) && tab.hasAttribute("pending")) {
          win.gBrowser.insertBrowser(tab);
          win.gBrowser.reloadTab(tab);
        }
      }, i * LOAD_GAP_MS));
    },
    open() {
      win.BrowserCommands.openTab();
      return idOf(win.gBrowser.selectedTab);
    },
    openUrl(url, from) {
      const opener = get(from);
      const { scriptSecurityManager } = Services;
      const triggeringPrincipal = url.startsWith("file:") ? scriptSecurityManager.createContentPrincipal(Services.io.newURI(url), {}) : scriptSecurityManager.createNullPrincipal({});
      const tab = win.gBrowser.addTab(url, { triggeringPrincipal, ...(opener && { openerBrowser: opener.linkedBrowser, userContextId: opener.userContextId }) });
      win.gBrowser.selectedTab = tab;
      return idOf(tab);
    },
    duplicate(id) {
      const tab = get(id);
      return tab ? win.duplicateTabIn(tab, "tabshifted") : null;
    },
    reload(id) {
      const tab = get(id);
      if (tab) {
        win.gBrowser.reloadTab(tab);
      }
    },
    nav(id, step) {
      const tab = get(id);
      if (!tab) {
        return;
      }
      if (step === "back") {
        tab.linkedBrowser.goBack();
      } else if (step === "forward") {
        tab.linkedBrowser.goForward();
      } else if (tab.hasAttribute("busy")) {
        tab.linkedBrowser.stop();
      } else {
        win.gBrowser.reloadTab(tab);
      }
    },
    focusPage() {
      win.gBrowser.selectedBrowser.focus();
    },
    closedIds: () => SessionStore.getClosedTabDataForWindow(win).map(t => t.closedId),
    reopenCard(uid) {
      const index = SessionStore.getClosedTabDataForWindow(win).findIndex(t => isCard(t.state?.extData, uid));
      if (index >= 0) {
        SessionStore.undoCloseTab(win, index);
      }
      return index >= 0;
    },
    reopen(closed) {
      for (const closedId of closed) {
        const index = this.closedIds().indexOf(closedId);
        if (index >= 0) {
          SessionStore.undoCloseTab(win, index);
        }
      }
    },
    close(list) {
      const doomed = list.map(get).filter(Boolean);
      const opened = doomed.length >= all().length ? this.open() : null;
      for (const tab of doomed) {
        win.gBrowser.removeTab(tab, { animate: false });
      }
      return opened;
    },
    group(list) {
      const tabs = list.map(get).filter(groupable);
      return tabs.length ? (win.gBrowser.addTabGroup(tabs, { insertBefore: tabs[0] })?.id ?? null) : null;
    },
    join(id, groupId) {
      const tab = get(id);
      const group = groupById(groupId);
      if (groupable(tab) && group && tab.group !== group) {
        group.addTabs([tab]);
      }
    },
    leave(id) {
      const tab = get(id);
      if (tab?.group) {
        win.gBrowser.ungroupTab(tab);
      }
    },
    dissolve(groupId) {
      groupById(groupId)?.ungroupTabs();
    },
    rename(groupId, label) {
      const group = groupById(groupId);
      if (group) {
        group.label = label;
      }
    },
    recolor(groupId) {
      const group = groupById(groupId);
      if (group) {
        group.color = GROUP_COLORS[(GROUP_COLORS.indexOf(group.color) + 1) % GROUP_COLORS.length];
      }
    },
    onLeave(heir) {
      const { gBrowser } = win;
      const original = gBrowser._findTabToBlurTo?.bind(gBrowser);
      if (original) {
        gBrowser._findTabToBlurTo = (tab, ...rest) => get(heir(idOf(tab))) ?? original(tab, ...rest);
      }
    },
    subscribe({ change, select, restoring }) {
      const box = win.gBrowser.tabContainer;
      for (const type of CHANGE_EVENTS) {
        box.addEventListener(type, e => change(e, idOf));
      }
      win.gBrowser.addTabsProgressListener({ onLocationChange: browser => change({ type: "LocationChange", target: win.gBrowser.getTabForBrowser(browser) }, idOf) });
      box.addEventListener("TabClose", e => byId.delete(ids.get(e.target)));
      box.addEventListener("TabSelect", select);
      box.addEventListener("SSTabRestoring", e => restoring(idOf(e.target)));
    },
  };
}
