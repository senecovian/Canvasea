import { copyText, readClipboard } from "../bridge/clipboard.mjs";
import { lostItems, storeImage, takeLostItems } from "../bridge/boards.mjs";
import { bounds, intersects, toWorld } from "../core/geometry.mjs";
import { toMarkdown } from "../core/export.mjs";
import { isBlankPage } from "../core/ghost.mjs";
import { NOTE } from "../core/notes.mjs";
import { crosses, moveStroke, newId, strokeRect } from "../core/strokes.mjs";
import { select } from "../core/model.mjs";
import { viewport } from "../core/view.mjs";

const PICTURE_MAX = 640;
const REOPEN_TRIES = 20;
const REOPEN_MS = 100;
const count = (n, one) => (n ? [`${n} ${one}${n === 1 ? "" : "s"}`] : []);

export function createEdit(app) {
  const { win, model, tabs, stage, notes, items, history } = app;
  const chosen = () => [...model.selection].filter(id => items.rect(id));

  const closePages = ids => {
    const worth = app.settings.undoBar ? app.list.filter(i => ids.includes(i.id) && !isBlankPage(i.url)).length : 0;
    const before = new Set(worth ? tabs.closedIds() : []);
    app.stacks.stay(ids);
    app.quiet = true;
    const opened = tabs.close(ids);
    app.quiet = false;
    app.render();
    if (opened) {
      app.camera.focus(opened);
    }
    const reopen = (tries = REOPEN_TRIES) => {
      const closed = tabs.closedIds().filter(id => !before.has(id)).sort((a, b) => a - b).slice(0, worth);
      if (closed.length < worth && tries) {
        win.setTimeout(reopen, REOPEN_MS, tries - 1);
      } else {
        tabs.reopen(closed);
      }
    };
    return worth ? reopen : null;
  };

  const edit = {
    deleteSelected: () => edit.deleteItems(chosen()),
    deleteItems(ids) {
      const pages = ids.filter(id => app.stacks.card(id));
      const rest = ids.filter(id => !app.stacks.card(id));
      if (!ids.length) {
        return;
      }
      const noteCount = rest.filter(id => notes.get(id)).length;
      if (rest.length) {
        history.run(() => notes.erase(rest));
      }
      const reopen = pages.length ? closePages(pages) : null;
      model.selection.clear();
      app.render();
      if (app.settings.undoBar && (rest.length || reopen)) {
        const what = [...count(pages.length, "tab"), ...count(noteCount, "note"), ...count(rest.length - noteCount, "drawing")].join(", ");
        stage.toast.show(rest.length ? `Deleted ${what}` : `Closed ${what}`, "Undo", () => {
          if (rest.length) {
            history.undo();
          }
          reopen?.();
        });
      }
    },
    clearable(inView) {
      const { w, h } = stage.size();
      const view = viewport(model.camera, w, h);
      const inks = notes.strokes().filter(s => s.tool !== "eraser");
      return [...notes.all().filter(n => !inView || intersects(view, n)), ...inks.filter(s => !inView || crosses(s, view))].map(i => i.id);
    },
    clearNotes(inView) {
      edit.deleteItems(edit.clearable(inView));
      stage.under.focus();
    },
    duplicate() {
      const ids = chosen();
      ids.filter(id => model.cards.has(id)).forEach(id => tabs.duplicate(id));
      const copies = history.run(() => ids.filter(id => !model.cards.has(id)).map(id => (notes.get(id) ? notes.duplicate(id) : notes.duplicateStroke(id))));
      if (copies.length) {
        select(model, copies);
        notes.touch();
        app.render();
      }
    },
    nudge(dx, dy) {
      const ids = chosen();
      history.run(() => items.mover(ids)(dx, dy));
      items.save(ids);
      app.layout();
    },
    pageSize(id, w, h) {
      const card = model.cards.get(id);
      const size = w ? { w, h, fit: false } : { ...app.defaultSize(), fit: true };
      const near = app.browsing;
      app.glide(() => {
        const pushed = history.run(() => {
          Object.assign(card, size);
          return app.items.separate([...model.cards.keys()].filter(other => other !== id));
        });
        app.save([id, ...pushed]);
        app.layout();
      });
      if (near) {
        app.camera.focus(id);
      }
    },
    copyMarkdown() {
      const list = items.all().filter(i => !model.selection.size || model.selection.has(i.id));
      const info = new Map(app.list.map(i => [i.id, i]));
      const pages = list.filter(i => i.kind === "page").flatMap(i => app.stacks.members(i.id).filter(id => info.has(id)).map(id => ({ ...info.get(id), why: app.stacks.card(id).why })));
      const found = list.filter(i => i.kind === "note").map(i => ({ text: notes.get(i.id).text, source: notes.get(i.id).source, group: i.group }));
      copyText(toMarkdown({ pages, notes: found, groups: tabs.groups() }));
      stage.toast.show(`Copied ${[...count(pages.length, "link"), ...count(found.filter(n => n.text.trim()).length, "note")].join(" and ") || "nothing"} as Markdown`);
    },
    openSource(id) {
      const { url } = notes.get(id).source;
      const open = app.list.find(i => i.url === url);
      if (open) {
        app.camera.focus(open.id);
      } else {
        tabs.openUrl(url);
      }
    },
    async paste(point) {
      edit.insert(await readClipboard(win), point);
    },
    async insert({ image, images = image ? [image] : [], text, dropped, onto }, point) {
      const at = point ?? { x: stage.size().w / 2, y: stage.size().h / 2 };
      for (const [i, blob] of images.entries()) {
        await edit.addPicture(blob, { x: at.x + i * 30, y: at.y + i * 30 });
      }
      const words = images.length ? "" : (text ?? "").trim();
      if (/^https?:\/\/\S+$/i.test(words)) {
        const { x, y } = toWorld(model.camera, at.x, at.y);
        const size = app.defaultSize();
        if (onto == null) {
          app.spawnAt = { x: x - size.w / 2, y: y - size.h / 2, ...size };
        }
        app.joining = onto;
        tabs.openUrl(words, dropped ? app.sources.dropped(words, Date.now()) : null);
        app.joining = null;
      } else if (words) {
        const lines = words.split("\n").reduce((sum, line) => sum + Math.ceil((line.length + 1) / 56), 0);
        const source = app.sources.find(words, Date.now());
        const height = NOTE.head + (source ? 52 : 24) + lines * 24;
        notes.create({ point: at, text: words, source, h: Math.min(900, Math.max(NOTE.h / 2, height)) });
      }
    },
    async addPicture(blob, point) {
      const bitmap = await win.createImageBitmap(blob);
      const shrink = Math.min(1, PICTURE_MAX / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(NOTE.minW, Math.round(bitmap.width * shrink));
      const h = Math.round((w * bitmap.height) / bitmap.width) + NOTE.head;
      bitmap.close();
      const image = await storeImage(win, newId("picture-"), blob);
      const id = notes.create({ point, w, h, image, paper: "white", pattern: "plain" });
      notes.activate(null);
      select(model, [id]);
      app.render();
      return id;
    },
    lost() {
      const found = lostItems(win);
      return [...count(found.flatMap(l => l.notes).length, "note"), ...count(found.flatMap(l => l.strokes).filter(s => s.tool !== "eraser").length, "drawing")].join(", ");
    },
    bringLost() {
      const brought = takeLostItems(win).map(list => {
        const from = bounds([...list.notes, ...list.strokes.map(strokeRect)]);
        const all = bounds(items.obstacles());
        const [dx, dy] = all ? [all.x - from.x, all.y + all.h + 200 - from.y] : [0, 0];
        list.notes.forEach(note => notes.put(Object.assign(note, { x: note.x + dx, y: note.y + dy })));
        notes.setStrokes([...notes.strokes(), ...list.strokes.map(s => moveStroke(s, dx, dy))]);
        return { ...from, x: from.x + dx, y: from.y + dy };
      });
      if (brought.length) {
        history.clear();
        app.render();
        app.camera.show(bounds(brought));
      }
    },
  };
  return edit;
}
