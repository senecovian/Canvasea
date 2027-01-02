import { checkUpdate, installedVersion, markSeen, offline, peekUpdate, readNotes, restart, seenVersion } from "../bridge/update.mjs";
import { releases, updateText } from "../core/changelog.mjs";
import { newer } from "../core/version.mjs";

let started = false;

export function createNews(app) {
  const { win, stage } = app;
  let accepted = null;

  const open = ({ run, ...content }) => {
    accepted = run ?? null;
    stage.news.fill(content);
    if (stage.popup !== "news") {
      stage.show("news");
    }
    app.layout();
  };

  const ready = result => !!result.version && !result.blocked && !result.rejected;

  const say = result => stage.toast.show(updateText(result), ready(result) ? "Restart now" : null, ready(result) ? restart : null);

  const failed = (error, message, retry) => {
    console.error(error);
    stage.toast.show(message, "Try again", retry);
  };

  const install = async (source, read) => {
    stage.toast.show("Downloading the update\u2026");
    try {
      const result = await checkUpdate(source, true);
      if (read && ready(result)) {
        markSeen(read);
      }
      say(result);
    } catch (error) {
      failed(error, "Could not download the update.", () => install(source, read));
    }
  };

  const auto = async () => {
    const result = await checkUpdate();
    if (result.version) {
      const button = { label: "Restart now", accessKey: "R", callback: restart };
      win.gNotificationBox?.appendNotification("canvasfox-update", { label: updateText(result), priority: win.gNotificationBox.PRIORITY_INFO_MEDIUM }, ready(result) ? [button] : []);
    }
  };

  const news = {
    accept: () => accepted?.(),
    async check(source, manual) {
      if (manual) {
        stage.toast.show("Checking for updates\u2026");
      }
      try {
        const offer = await peekUpdate(source, manual);
        if (offer.ready || !offer.version) {
          if (manual || offer.ready) {
            say(offer);
          }
          return;
        }
        const list = await readNotes(source).then(log => releases(log, offer.current, offer.version), () => []);
        stage.toast.close();
        open({ title: `Canvasfox ${offer.version} is available`, list, yes: "Update", no: "Not now", run: () => install(source, list.length && offer.version) });
      } catch (error) {
        if (manual) {
          failed(error, "Could not check for updates. Check your connection.", () => news.check(source, true));
        }
      }
    },
    async whatsNew(source) {
      const current = await installedVersion();
      const seen = seenVersion();
      if (app.settings.showNews && seen && newer(current, seen)) {
        const list = releases(await readNotes(source), seen, current);
        if (list.length) {
          open({ title: `What's new in Canvasfox ${current}`, list, yes: "OK" });
        }
      }
      markSeen(current);
    },
    async start() {
      if (started || offline()) {
        return;
      }
      started = true;
      await news.whatsNew().catch(error => console.error(error));
      const mode = app.settings.updateMode;
      if (mode === "auto") {
        await auto();
      } else if (mode === "ask" && stage.popup !== "news") {
        await news.check();
      }
    },
  };
  return news;
}
