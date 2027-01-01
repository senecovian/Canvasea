import { openImport } from "../bridge/import.mjs";
import { installedVersion } from "../bridge/update.mjs";
import { loadKeys, resetSettings, saveKeys, saveSetting } from "../bridge/settings.mjs";
import { bindable, combo } from "../core/keys.mjs";
import { valid } from "../core/settings.mjs";

const ASK_MS = 4000;

export function attachPopups(app) {
  const { win, stage } = app;
  const { finder, help, over, panel } = stage;
  let waiting = null;
  let asking = 0;

  const ask = on => {
    win.clearTimeout(asking);
    asking = on ? win.setTimeout(ask, ASK_MS, false) : 0;
    panel.askReset(on);
  };

  const reset = () => {
    const sure = !!asking;
    ask(!sure);
    if (sure) {
      resetSettings();
    }
  };

  const wait = id => {
    waiting = id;
    help.update(app.keymap, id);
    if (id) {
      help.el.querySelector(`[data-key="${id}"]`).focus();
    }
  };

  const close = () => {
    waiting = null;
    stage.show(null);
    stage.under.focus();
    app.layout();
  };

  const links = { update: () => (close(), app.commands.checkUpdates()), help: () => stage.show("help"), import: () => openImport(win), reset };

  panel.el.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.num) {
      const key = button.dataset.num;
      saveSetting(key, valid(key, Math.max(0, app.settings[key] + Number(button.dataset.by))));
    } else if (button?.dataset.toggle) {
      saveSetting(button.dataset.toggle, !app.settings[button.dataset.toggle]);
    } else if (button?.dataset.set) {
      saveSetting(button.dataset.set, JSON.parse(button.dataset.value));
    } else if (button?.dataset.part) {
      const { part: key, value } = button.dataset;
      const off = app.settings[key].split(",");
      saveSetting(key, valid(key, (off.includes(value) ? off.filter(id => id !== value) : [...off, value]).join()));
    } else if (button?.dataset.link) {
      links[button.dataset.link]();
    }
  });

  panel.el.addEventListener("input", ({ target }) => {
    if (target.dataset.num && target.value !== "") {
      saveSetting(target.dataset.num, valid(target.dataset.num, Math.round(Number(target.value))));
    }
  });

  stage.news.el.addEventListener("click", event => {
    const button = event.target.closest("[data-answer]");
    if (button) {
      close();
      if (button.dataset.answer === "yes") {
        app.news.accept();
      }
    }
  });

  app.about = async () => {
    stage.about.fill(await installedVersion());
    if (stage.popup !== "about") {
      stage.show("about");
    }
    app.layout();
  };

  stage.about.el.addEventListener("click", event => {
    const url = event.target.closest("[data-url]")?.dataset.url;
    if (url) {
      close();
      app.tabs.openUrl(url);
    }
  });

  help.el.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.reset) {
      saveKeys({});
    } else if (button) {
      wait(button.dataset.key);
    }
  });

  finder.input.addEventListener("input", () => app.find.update());
  finder.el.addEventListener("click", event => {
    const row = event.target.closest("[data-hit]");
    if (row) {
      app.find.run(Number(row.dataset.hit));
    }
  });

  over.addEventListener("wheel", event => event.target.closest(".cv-panel") && event.stopPropagation());

  win.addEventListener(
    "mousedown",
    event => {
      if (stage.popup && !event.target.closest?.(".cv-panel, .cv-hud")) {
        waiting = null;
        stage.show(null);
        app.layout();
      }
    },
    true
  );

  win.addEventListener(
    "keydown",
    event => {
      if (!stage.popup) {
        return;
      }
      if (waiting && event.key !== "Escape") {
        const name = combo(event);
        if (bindable(name)) {
          saveKeys({ ...loadKeys(), [waiting]: name });
          wait(null);
        }
      } else if (waiting) {
        wait(null);
      } else if (event.key === "Escape") {
        close();
      } else if (stage.popup === "find" && event.key === "Enter") {
        app.find.run();
      } else if (stage.popup === "find" && ["ArrowDown", "ArrowUp"].includes(event.key)) {
        finder.move(event.key === "ArrowDown" ? 1 : -1);
      } else {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );
}
