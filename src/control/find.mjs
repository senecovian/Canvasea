import { ACTIONS, keysOf } from "../core/keys.mjs";
import { noteTitle } from "../core/notes.mjs";
import { search } from "../core/search.mjs";

const HIDDEN = new Set(["find", "enter"]);

export function createFind(app) {
  const { stage, notes, tabs } = app;
  const { finder } = stage;
  let hits = [];

  const entries = () => {
    const lost = app.commands.lost();
    return [
      ...app.list.map(i => ({ title: i.title, more: [app.model.cards.get(i.id)?.why, i.url.startsWith("http") ? i.url.replace(/^https?:\/\/(www\.)?/, "") : ""].filter(Boolean).join(" \u2014 "), kind: "Page", icon: i.icon, run: () => app.camera.focus(i.id) })),
      ...notes.all().map(note => ({ title: noteTitle(note), more: note.text.replace(/\s+/g, " ").slice(0, 400), kind: "Note", run: () => (notes.activate(note.id), notes.focus(note.id)) })),
      ...tabs.groups().map(g => ({ title: g.label || "Untitled", more: `${g.members.length} pages`, kind: "Group", run: () => app.camera.show(app.items.frames().find(f => f.id === g.id)?.rect) })),
      ...(lost ? [{ title: "Bring back notes and drawings from closed windows", more: lost, kind: "Command", run: () => app.commands.bringLost() }] : []),
      { title: "Check for updates", kind: "Command", run: () => app.commands.checkUpdates() },
      ...ACTIONS.filter(a => !HIDDEN.has(a.id)).map(a => ({ title: a.label, more: keysOf(app.keymap, a.id)[0] ?? "", kind: "Command", run: () => app.commands[a.id]() })),
    ];
  };

  const find = {
    open() {
      if (stage.show("find")) {
        finder.input.value = "";
        find.update();
        finder.input.focus();
      }
    },
    update() {
      hits = search(finder.input.value, entries());
      finder.show(hits);
    },
    run(index = finder.index) {
      const hit = hits[index];
      if (hit) {
        stage.show(null);
        stage.under.focus();
        hit.run();
      }
    },
  };
  return find;
}
