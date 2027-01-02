import { copyText } from "../bridge/clipboard.mjs";
import { openImport } from "../bridge/import.mjs";
import { keysOf, showKey } from "../core/keys.mjs";
import { select } from "../core/model.mjs";
import { WAYS } from "../core/tidy.mjs";
import { hiddenButtons } from "../core/toolbar.mjs";
import { openMenu } from "../view/menu.mjs";

const SIZES = [["Fit the window"], ["Phone, 390 \u00d7 844", 390, 844], ["Tablet, 820 \u00d7 1180", 820, 1180], ["Laptop, 1440 \u00d7 900", 1440, 900], ["Desktop, 1920 \u00d7 1080", 1920, 1080]];

export function createMenu(app) {
  const { win, model, tabs, notes, commands, stage } = app;

  const page = id => {
    const info = app.list.find(i => i.id === id);
    return [
      ["Go to page", () => app.camera.focus(id)],
      ["Reload", () => tabs.reload(id)],
      ["Duplicate", () => commands.duplicate()],
      [model.cards.get(id).why ? "Edit page note" : "Add page note", () => commands.why(id)],
      ["Copy link", () => copyText(info.url)],
      ["Page size", SIZES.map(([label, w, h]) => [label, () => commands.pageSize(id, w, h)])],
      null,
      info.group ? ["Ungroup", () => commands.ungroup()] : ["Group", () => commands.group()],
      null,
      ["Close", () => commands.deleteSelected()],
    ];
  };

  const note = id => [
    ["Go to note", () => (notes.activate(id), notes.focus(id))],
    ["Duplicate", () => commands.duplicate()],
    ["Copy text", () => copyText(notes.get(id).text), !notes.get(id).text],
    ["Save as image", () => app.paint.save(notes.get(id))],
    null,
    ["Delete", () => commands.deleteSelected()],
  ];

  const many = () => [
    ["Group pages", () => commands.group(), ![...model.selection].some(id => model.cards.has(id))],
    ["Duplicate", () => commands.duplicate()],
    ["Copy as Markdown", () => commands.copyMarkdown()],
    null,
    ["Delete or close", () => commands.deleteSelected()],
  ];

  const group = id => {
    const members = tabs.groups().find(g => g.id === id).members;
    return [
      ["Rename", () => app.rename(id)],
      ["Change color", () => tabs.recolor(id)],
      ["Copy as Markdown", () => (select(model, app.items.inGroup(id)), commands.copyMarkdown())],
      null,
      ["Ungroup", () => (select(model, members), commands.ungroup())],
      ["Close all in group", () => commands.deleteItems(members)],
    ];
  };

  const clearing = () => {
    const [seen, every] = [true, false].map(inView => commands.clearable(inView).length);
    return ["Clear notes and drawings", [[`Only in view (${seen})`, () => commands.clearNotes(true), !seen], [`Everywhere (${every})`, () => commands.clearNotes(false)]], !every];
  };

  const loading = () => {
    const count = tabs.unloaded().length;
    return [count ? `Load all pages (${count})` : "Load all pages", () => tabs.loadAll(), !count];
  };

  const ways = () => WAYS.map(([way, label]) => [label, () => commands.arrange(way)]);

  const canvas = point => [
    ["New tab here", () => commands.newTab(point)],
    ["New note here", () => commands.newNote(point)],
    ["Paste here", () => commands.paste(point)],
    ["Draw", () => commands.draw()],
    null,
    ["Undo", () => commands.undo(), !app.history.canUndo],
    ["Redo", () => commands.redo(), !app.history.canRedo],
    ["Reopen closed tab", () => commands.reopenTab(), !tabs.closedIds().length],
    ["Select everything", () => commands.selectAll()],
    ["Tidy", () => commands.tidy()],
    ["Tidy as", ways()],
    ["See everything", () => commands.overview()],
    clearing(),
    null,
    ["Copy as Markdown", () => commands.copyMarkdown()],
    ["Find", () => commands.find()],
    ["Import from another browser", () => openImport(win)],
    ["Settings", () => commands.settings()],
  ];

  const pageList = () => app.list.map(i => [i.title, () => app.camera.focus(i.id), false, null, { icon: i.icon, now: i.id === tabs.selectedId() }]);

  const stackList = (ids, el) =>
    openMenu(
      win,
      app.list.filter(i => ids.includes(i.id)).map(i => [i.title, () => app.select(i.id), false, null, { icon: i.icon, now: i.id === tabs.selectedId() }]),
      null,
      { el, position: "after_start" }
    );

  let dropped = null;
  let again = false;
  const live = () => dropped.popup.state !== "closed" || win.performance.now() - dropped.hid < 100;
  win.addEventListener("mousedown", event => (again = !!dropped?.el.contains(event.target) && live()), true);

  const drop = (id, items) => {
    const { host, hud } = stage;
    const el = hud.button(id);
    if (again && dropped.el === el) {
      const { popup } = dropped;
      again = false;
      dropped = null;
      popup.hidePopup();
      return popup;
    }
    const popup = openMenu(win, items, null, { el, position: app.settings.toolbarPlace === "top" ? "after_start" : "before_start" });
    const mine = (dropped = { el, popup, hid: -Infinity });
    host.classList.add("cv-more");
    popup.addEventListener("popuphiding", event => event.target === popup && (mine.hid = win.performance.now()));
    popup.addEventListener("popuphidden", event => event.target === popup && host.classList.remove("cv-more"));
    return popup;
  };

  stage.hud.button("tidy").addEventListener("contextmenu", event => {
    event.preventDefault();
    event.stopPropagation();
    drop("tidy", ways());
  });

  const button = ({ id, title, keys }) => {
    if (id === "pageList") {
      return [title, pageList()];
    }
    if (id === "tidy") {
      return [title, ways()];
    }
    const key = keysOf(app.keymap, id)[0] ?? keys;
    if (id === "closeTabs" && commands.mustAsk()) {
      return [title, [[`Close ${commands.closable().length} tabs`, () => commands.closeAll()]]];
    }
    return [title, () => commands[id](), false, key && showKey(key, win.navigator.platform.startsWith("Mac"))];
  };

  return {
    tabs: stackList,
    pages: () => drop("pageList", pageList()),
    more: () =>
      drop("more", [["About Canvasfox", () => app.about()], ["Customize toolbar", () => stage.popup === "settings" || commands.settings()], null, ...hiddenButtons(app.settings.toolbarHidden).map(button), loading(), clearing()]),
    itemsFor(target, point) {
      const id = app.pick(target, point);
      if (id !== null) {
        if (!model.selection.has(id)) {
          select(model, [id]);
        }
        app.render();
        if (model.selection.size > 1) {
          return many();
        }
        return model.cards.has(id) ? page(id) : notes.get(id) ? note(id) : many();
      }
      const frame = target.closest(".cv-group")?.dataset.group;
      return frame ? [...group(frame), null, ...canvas(point).slice(0, 4)] : canvas(point);
    },
    open(event) {
      return openMenu(win, this.itemsFor(event.target, stage.local(event)), event);
    },
  };
}
