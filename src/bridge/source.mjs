import { createSources } from "../core/sources.mjs";

const NAME = "CanvasfoxSource";
const BASE = "chrome://canvasfox/content/bridge/";
let registered = false;

function register() {
  if (registered) {
    return;
  }
  registered = true;
  ChromeUtils.registerWindowActor(NAME, {
    parent: { esModuleURI: `${BASE}SourceParent.sys.mjs` },
    child: {
      esModuleURI: `${BASE}SourceChild.sys.mjs`,
      events: { click: { capture: true }, auxclick: { capture: true }, contextmenu: { capture: true }, copy: { capture: true }, dragstart: { capture: true } },
    },
    messageManagerGroups: ["browsers"],
    allFrames: true,
    safeForUntrustedWebProcess: true,
  });
}

export function watchSources(win, idOf) {
  register();
  const sources = createSources();
  win.gBrowser.tabbox.addEventListener("canvasfox:source", ({ target, detail }) => {
    const tab = win.gBrowser.getTabForBrowser(target);
    if (!tab) {
      return;
    }
    if (detail.kind === "link") {
      sources.link(idOf(tab), detail.text, Date.now());
    } else if (detail.kind === "drag") {
      sources.drag(idOf(tab), detail, Date.now());
    } else {
      sources.text(detail, Date.now());
    }
  });
  return sources;
}
