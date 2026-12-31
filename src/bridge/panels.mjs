const RADIUS = 10;

export function createPanels(win) {
  const doc = win.document;
  const applied = new WeakMap();
  const pdf = browser => browser.contentPrincipal?.originNoSuffix === "resource://pdf.js";
  const panelOf = tab => (tab.linkedPanel ? doc.getElementById(tab.linkedPanel) : null);

  const locate = ({ target, clientX: x, clientY: y }) => {
    while ((target.ownerDocument ?? target) !== doc) {
      const view = (target.ownerDocument ?? target).defaultView;
      const frame = view.browsingContext.embedderElement;
      const box = frame.getBoundingClientRect();
      const scale = box.width / view.innerWidth;
      x = box.x + x * scale;
      y = box.y + y * scale;
      target = frame;
    }
    return { target, clientX: x, clientY: y };
  };

  return {
    locate,
    reset: tab => applied.delete(tab.linkedBrowser),
    show(tab, box, size, k, z, zoom) {
      const panel = panelOf(tab);
      if (!panel) {
        return false;
      }
      const browser = tab.linkedBrowser;
      if (!win.gBrowser.canvasBrowsers.has(browser) || !panel.classList.contains("cv-page")) {
        win.gBrowser.canvasBrowsers.add(browser);
        panel.classList.add("split-view-panel-active", "cv-page");
        browser.preserveLayers(false);
        browser.renderLayers = true;
        browser.docShellIsActive = !doc.hidden || tab.selected;
      }
      if (applied.get(browser) !== zoom && !pdf(browser)) {
        win.ZoomManager.setZoomForBrowser(browser, zoom);
        browser.tabHasCustomZoom = true;
        applied.set(browser, zoom);
      }
      const ratio = win.devicePixelRatio;
      const snap = v => Math.round(v * ratio) / ratio;
      panel.style.width = `${size.w}px`;
      panel.style.height = `${size.h}px`;
      panel.style.transform = `translate(${snap(box.x)}px,${snap(box.y)}px) scale(${k})`;
      panel.style.zIndex = z;
      panel.style.borderRadius = `${Math.abs(k - 1) < 0.001 ? 0 : RADIUS / k}px`;
      return browser.fullZoom;
    },
    park(tab) {
      const panel = panelOf(tab);
      if (!panel?.classList.contains("cv-page")) {
        return false;
      }
      panel.classList.remove("split-view-panel-active", "cv-page");
      win.gBrowser.canvasBrowsers.delete(tab.linkedBrowser);
      if (!tab.selected) {
        tab.linkedBrowser.docShellIsActive = false;
      }
      return true;
    },
    tabFor(target) {
      const panel = target.closest?.(".browserSidebarContainer");
      return panel ? (win.gBrowser.tabs.find(t => t.linkedPanel === panel.id) ?? null) : null;
    },
  };
}
