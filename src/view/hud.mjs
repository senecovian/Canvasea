import { BUTTONS, PIECES, hiddenButtons } from "../core/toolbar.mjs";
import { h, setText } from "./dom.mjs";
import { icon } from "./icons.mjs";

const MARGIN = 24;

export function createHud(doc) {
  const buttons = {};
  const names = {};
  const piece = ([id, label]) => h(doc, "div", { class: "cv-piece", role: "group", "aria-label": label, "data-piece": id });
  const pieces = Object.fromEntries(Object.entries(PIECES).map(entry => [entry[0], piece(entry)]));
  for (const { id, piece: home, name, title, icon: glyph, main } of BUTTONS) {
    names[id] = h(doc, "span", { class: "cv-name" }, name);
    buttons[id] = h(doc, "button", { "data-cmd": id, class: main ? "cv-main" : "", title, "aria-label": title }, ...(glyph ? [icon(doc, glyph)] : []), names[id]);
    pieces[home].append(buttons[id]);
  }
  const el = h(doc, "div", { class: "cv-hud", role: "toolbar", "aria-label": "Canvas toolbar" }, ...Object.values(pieces), h(doc, "span", { class: "cv-grip" }));
  let shown = "";
  let off = new Set();
  let many = false;

  const fit = () => {
    if (!el.parentNode) {
      return;
    }
    el.classList.remove("cv-tight");
    el.classList.toggle("cv-tight", el.offsetWidth > el.parentNode.clientWidth - MARGIN);
  };

  const hide = states => {
    for (const [id, off] of Object.entries(states)) {
      buttons[id].hidden = off;
    }
    const now = Object.keys(buttons).filter(id => !buttons[id].hidden).join();
    if (now === shown) {
      return;
    }
    shown = now;
    for (const node of Object.values(pieces)) {
      node.hidden = [...node.children].every(button => button.hidden);
    }
    fit();
  };

  const apply = () =>
    hide({ ...Object.fromEntries(BUTTONS.filter(b => !b.fixed).map(b => [b.id, off.has(b.id) || (b.unit === "pages" && !many)])), more: !off.size });

  hide({ group: true, ungroup: true, deleteSelected: true });

  return {
    el,
    fit,
    button: id => buttons[id],
    update({ toolbarLayout, toolbarLabels, toolbarSize, toolbarHidden }) {
      Object.assign(el.dataset, { layout: toolbarLayout, labels: toolbarLabels, size: toolbarSize });
      off = new Set(hiddenButtons(toolbarHidden).map(b => b.id));
      apply();
      fit();
    },
    setZoom: k => setText(names.actual, `${Math.round(k * 100)}%`),
    setPages(index, count) {
      const text = `${index + 1} / ${count}`;
      if (names.pageList.textContent === text) {
        return;
      }
      names.pageList.textContent = text;
      many = count > 1;
      apply();
    },
    setCloseAll(count) {
      buttons.closeAll.classList.toggle("cv-armed", !!count);
      setText(names.closeAll, count ? `Close ${count} ${count === 1 ? "tab" : "tabs"}?` : "Close all");
      fit();
    },
    setDrawing(on) {
      buttons.draw.classList.toggle("cv-on", on);
      buttons.draw.setAttribute("aria-pressed", String(on));
    },
    setSelection: ({ pages, grouped, total }) => hide({ group: !pages, ungroup: !grouped, deleteSelected: !total }),
    setKeys(name) {
      for (const { id, title, keys } of BUTTONS) {
        const key = name(id) ?? keys;
        buttons[id].title = key ? `${title} (${key})` : title;
      }
    },
  };
}
