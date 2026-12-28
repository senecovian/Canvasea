from urllib.parse import quote

from marionette_driver import Wait
from marionette_harness import MarionetteTestCase

APP = """
const { Canvasea } = ChromeUtils.importESModule("chrome://browser/content/canvasea/Canvasea.sys.mjs");
const app = Canvasea.get(window);
"""


def page(title):
    return "data:text/html," + quote(f"<title>{title}</title>{title}")


class TestRestart(MarionetteTestCase):
    def setUp(self):
        super().setUp()
        self.marionette.enforce_gecko_prefs({"browser.startup.page": 3})
        self.marionette.set_context("chrome")
        self.ready()

    def tearDown(self):
        self.marionette.restart(in_app=False, clean=True)
        super().tearDown()

    def run_app(self, body, *args):
        return self.marionette.execute_script(APP + body, script_args=list(args), sandbox=None)

    def ready(self):
        Wait(self.marionette, timeout=30).until(
            lambda _: self.run_app("return !!app && (app.state === 'open' || app.model.home !== null);")
        )
        self.run_app("app.transition.open();")
        Wait(self.marionette).until(lambda _: self.run_app("return app.state === 'open';"))

    def test_layout_and_groups_survive_restart(self):
        self.run_app(
            """
            const principal = Services.scriptSecurityManager.getSystemPrincipal();
            for (const url of arguments) {
              gBrowser.addTab(url, { triggeringPrincipal: principal });
            }
            """,
            page("Alpha"),
            page("Beta"),
        )
        Wait(self.marionette).until(
            lambda _: self.run_app("return gBrowser.tabs.filter(t => ['Alpha', 'Beta'].includes(t.label)).length === 2;")
        )
        self.run_app(
            """
            app.render();
            const tabs = ["Alpha", "Beta"].map(n => gBrowser.tabs.find(t => t.label === n));
            const ids = tabs.map(t => app.tabs.idOf(t));
            Object.assign(app.model.cards.get(ids[0]), { x: 1234, y: -567, w: 500, h: 333 });
            app.save([ids[0]]);
            app.tabs.rename(app.tabs.group(ids), "Work");
            app.render();
            """
        )
        self.marionette.restart(in_app=True)
        self.marionette.set_context("chrome")
        self.ready()
        state = self.run_app(
            """
            app.render();
            const tab = gBrowser.tabs.find(t => t.label === "Alpha");
            const card = app.model.cards.get(app.tabs.idOf(tab));
            return { rect: [card.x, card.y, card.w, card.h], group: tab.group?.label, cards: app.cards.size, tabs: gBrowser.tabs.length };
            """
        )
        self.assertEqual(state["rect"], [1234, -567, 500, 333])
        self.assertEqual(state["group"], "Work")
        self.assertEqual(state["cards"], state["tabs"])
