import os
import sys
import time

from marionette_harness import MarionetteTestCase

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pages

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "docs")

APP = "const app = ChromeUtils.importESModule('chrome://canvasea/content/Canvasea.sys.mjs').Canvasea.get(window);"

SETUP = """
const [urls] = arguments;
const principal = Services.scriptSecurityManager.getSystemPrincipal();
const initial = gBrowser.selectedTab;
const add = (u, parent) => gBrowser.addTab(u, { triggeringPrincipal: principal, ...(parent && { openerBrowser: parent.linkedBrowser }) });
const guide = add(urls[0]);
gBrowser.selectedTab = guide;
gBrowser.removeTab(initial, { animate: false });
const tides = add(urls[1], guide);
const map = add(urls[2], tides);
const stars = add(urls[3], guide);
window.cvTabs = [guide, tides, map, stars, add(urls[4]), add(urls[5])];
"""

ARRANGE = """
app.render();
const ids = window.cvTabs.map(t => app.tabs.idOf(t));
const { w, h } = app.model.cards.get(ids[0]);
const places = [[0, 0.14], [1, 0], [2, 0.16], [0, 1.72], [1, 1.62], [2, 1.62]];
places.forEach(([col, row], i) => {
  Object.assign(app.model.cards.get(ids[i]), { x: col * (w + 260), y: row * h });
});
app.save(ids);
const group = app.tabs.group(ids.slice(4));
app.tabs.rename(group, "Saturday");
while (app.tabs.groups()[0].color !== "orange") app.tabs.recolor(group);
app.select(ids[0]);
app.render();
"""


class Shots(MarionetteTestCase):
    def js(self, code, *args):
        return self.marionette.execute_script(APP + code, script_args=list(args), sandbox=None)

    def theme(self, dark):
        self.js("Services.prefs.setIntPref('ui.systemUsesDarkTheme', arguments[0]);", int(dark))

    def shot(self, name):
        time.sleep(2.5)
        box = self.marionette.find_element("id", "tabbrowser-tabbox")
        with open(os.path.join(OUT, name), "wb") as f:
            f.write(self.marionette.screenshot(element=box, format="binary"))

    def test_shots(self):
        self.marionette.set_context("chrome")
        self.theme(False)
        self.marionette.set_window_rect(x=0, y=0, width=1600, height=1000)
        time.sleep(1)
        self.js(SETUP, [pages.guide(), pages.tides(), pages.cove(), pages.stars(), pages.packing(), pages.cabin()])
        time.sleep(3)
        self.js(ARRANGE)
        self.js("app.camera.overview();")
        self.shot("overview.png")
        self.theme(True)
        self.js("app.setCamera(app.camera.at(app.tabs.idOf(window.cvTabs[0]), 0.64));")
        self.shot("focus.png")
