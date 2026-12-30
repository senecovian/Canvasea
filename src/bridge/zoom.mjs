const STEPS = { enlarge: 1, reduce: -1, reset: 0 };

export function hookZoom(win, change) {
  const { FullZoom, gBrowser } = win;
  const own = browser => browser.currentURI.spec.startsWith("about:reader") || FullZoom._isPDFViewer?.(browser);
  for (const [name, step] of Object.entries(STEPS)) {
    const original = FullZoom[name].bind(FullZoom);
    FullZoom[name] = async (browser = gBrowser.selectedBrowser) => {
      const tab = gBrowser.getTabForBrowser(browser);
      return tab && !own(browser) ? change(tab, step) : original(browser);
    };
  }
  return (tab, step) => FullZoom[step > 0 ? "enlarge" : "reduce"](tab.linkedBrowser);
}
