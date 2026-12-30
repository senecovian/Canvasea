import { promptSpot } from "../core/ghost.mjs";
import { project } from "../core/view.mjs";
import { createGhost } from "../view/ghost.mjs";

const POOF_MS = 450;
const TRIES = 20;
const RETRY_MS = 100;
const BLANK = /^about:(blank|newtab|home|privatebrowsing)/;

export function createGhosts(app) {
  const { win, model, tabs, stage } = app;
  const list = new Map();

  const drop = uid => {
    const ghost = list.get(uid);
    if (ghost) {
      win.clearTimeout(ghost.timer);
      list.delete(uid);
      app.schedule();
    }
    return ghost;
  };

  const poof = uid => {
    const ghost = drop(uid);
    if (ghost) {
      ghost.view.poof();
      win.setTimeout(ghost.view.remove, POOF_MS);
    }
  };

  const run = ghost => {
    win.clearTimeout(ghost.timer);
    ghost.since = win.performance.now();
    ghost.timer = win.setTimeout(poof, ghost.left, ghost.uid);
  };

  const hold = (uid, on) => {
    const ghost = list.get(uid);
    if (!ghost) {
      return;
    }
    if (on) {
      win.clearTimeout(ghost.timer);
      ghost.left -= win.performance.now() - ghost.since;
    } else {
      run(ghost);
    }
  };

  const restore = (uid, tries = TRIES) => {
    const ghost = list.get(uid);
    if (!ghost) {
      return;
    }
    win.clearTimeout(ghost.timer);
    const { browsing } = app;
    app.quiet = true;
    const done = tabs.reopenCard(uid);
    app.quiet = false;
    if (done) {
      win.setTimeout(() => {
        app.render();
        if (browsing) {
          app.camera.focus(tabs.selectedId());
        }
      });
    } else if (tries) {
      win.setTimeout(restore, RETRY_MS, uid, tries - 1);
    } else {
      poof(uid);
    }
  };

  return {
    add(id, tab) {
      const card = model.cards.get(id);
      const seconds = app.settings.ghost;
      if (!seconds || !card || BLANK.test(tab.linkedBrowser.currentURI?.spec ?? "about:blank")) {
        return;
      }
      const { uid, from, why, x, y, w, h } = card;
      drop(uid)?.view.remove();
      const view = createGhost(win.document, {
        title: tab.label,
        why,
        seconds,
        restore: () => restore(uid),
        dismiss: () => poof(uid),
        hold: on => hold(uid, on),
      });
      const ghost = { uid, from, rect: { x, y, w, h }, left: seconds * 1000, view };
      list.set(uid, ghost);
      stage.ghosts.append(view.outline);
      stage.prompts.append(view.prompt);
      run(ghost);
      app.schedule();
    },
    drop: uid => drop(uid)?.view.remove(),
    clear: () => [...list.keys()].forEach(uid => drop(uid).view.remove()),
    rects: () => [...list.values()].map(g => g.rect),
    layout(camera, vw, vh) {
      const placed = [...list.values()].map(g => {
        const box = project(camera, g.rect);
        return { uid: g.uid, from: g.from, box, spot: promptSpot(box, vw, vh), view: g.view };
      });
      const newestAway = placed.findLast(g => g.spot.away);
      for (const g of placed) {
        g.view.place(g.box, g.spot, !g.spot.away || g === newestAway);
      }
      return placed;
    },
  };
}
