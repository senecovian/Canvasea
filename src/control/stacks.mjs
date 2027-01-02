import { freeSlot, settle } from "../core/layout.mjs";
import { newId } from "../core/strokes.mjs";
import { saveRect } from "../bridge/persist.mjs";

const rectOf = ({ x, y, w, h, fit }) => ({ x, y, w, h, fit });

export function createStacks(app) {
  const { model, tabs, panels } = app;
  const { cards, under } = model;

  const card = id => cards.get(id) ?? under.get(id);
  const frontIn = stack => (stack ? [...cards].find(([, c]) => c.stack === stack)?.[0] : undefined);
  const frontOf = id => (cards.has(id) ? id : frontIn(under.get(id)?.stack));

  const members = id => {
    const stack = card(id)?.stack;
    return stack ? [...cards, ...under].filter(([, c]) => c.stack === stack).map(([each]) => each) : [id];
  };

  const heir = ids => {
    const current = tabs.selectedId();
    if (!ids.includes(current)) {
      return undefined;
    }
    const mates = members(current);
    const list = app.list.map(i => i.id).filter(id => mates.includes(id));
    const at = list.indexOf(current);
    return [...list.slice(at + 1), ...list.slice(0, at).reverse()].find(id => !ids.includes(id) && tabs.get(id));
  };

  const save = ids => {
    for (const id of ids) {
      const own = card(id);
      if (!own) {
        continue;
      }
      const mates = cards.has(id) && own.stack ? [...under].filter(([, c]) => c.stack === own.stack) : [];
      mates.forEach(([, c]) => Object.assign(c, rectOf(own)));
      for (const [each, value] of [[id, own], ...mates]) {
        const tab = tabs.get(each);
        if (tab) {
          saveRect(tab, value);
        }
      }
    }
  };

  const front = id => {
    const next = under.get(id);
    if (!next) {
      return;
    }
    const old = frontIn(next.stack);
    under.delete(id);
    cards.set(id, next);
    if (old === undefined) {
      next.z = ++model.z;
      return;
    }
    const prev = cards.get(old);
    Object.assign(next, rectOf(prev), { z: ++model.z });
    cards.delete(old);
    under.set(old, prev);
    if (model.selection.delete(old)) {
      model.selection.add(id);
    }
    const tab = tabs.get(old);
    if (tab) {
      panels.park(tab);
    }
    save([id]);
  };

  const put = (id, stack) => {
    const own = card(id);
    if (!own || (own.stack ?? own.uid) === stack) {
      return;
    }
    const old = own.stack;
    const led = cards.delete(id);
    under.delete(id);
    const heirId = led && old ? [...under].find(([, c]) => c.stack === old)?.[0] : undefined;
    if (heirId !== undefined) {
      Object.assign(under.get(heirId), rectOf(own));
      front(heirId);
    }
    const at = cards.get(frontIn(stack));
    own.stack = stack;
    if (at) {
      Object.assign(own, rectOf(at));
      under.set(id, own);
      model.selection.delete(id);
      const tab = tabs.get(id);
      if (tab) {
        panels.park(tab);
      }
    } else {
      own.z = ++model.z;
      cards.set(id, own);
    }
  };

  const spread = () => {
    const freed = [...under];
    if (freed.length) {
      app.history.clear();
    }
    for (const [id, own] of freed) {
      under.delete(id);
      Object.assign(own, freeSlot(app.items.obstacles(), own, own), { z: ++model.z });
      cards.set(id, own);
    }
    const stacked = [...cards].filter(([, c]) => c.stack);
    stacked.forEach(([, c]) => delete c.stack);
    save(stacked.map(([id]) => id));
  };

  tabs.onLeave(id => heir([id]));

  return {
    card,
    frontOf,
    front,
    save,
    members,
    shape: () => [...cards, ...under].map(([id, c]) => [id, c.stack ?? c.uid]),
    reshape(list) {
      list.forEach(([id, stack]) => put(id, stack));
      save(list.map(([id]) => id));
    },
    join(ids, host) {
      const base = cards.get(host);
      base.stack ??= base.uid;
      ids.forEach(id => put(id, base.stack));
      const group = tabs.groups().find(g => g.members.includes(host))?.id ?? null;
      for (const id of ids) {
        if (group) {
          tabs.join(id, group);
        } else {
          tabs.leave(id);
        }
      }
      save([host, ...ids]);
    },
    tear(id, at) {
      const host = cards.get(frontOf(id));
      const size = rectOf(host);
      const old = host.stack;
      put(id, newId("s-"));
      const own = cards.get(id);
      const rest = [...cards.values()].filter(c => c !== own);
      const left = old && rest.find(c => c.stack === old);
      Object.assign(own, size, { x: at.x - size.w / 2, y: at.y });
      Object.assign(own, settle(own, rest));
      if (left && left.from !== own.uid && ![...rest, ...under.values()].some(c => c.uid === own.from)) {
        own.from = left.uid;
      }
      save([id]);
    },
    adopt(stored, host) {
      const at = stored?.stack ? frontIn(stored.stack) : stored || app.spawnAt || (app.joining == null && app.settings.linkTabs === "page") ? undefined : frontOf(host);
      const base = cards.get(at);
      if (!base || !app.settings.pageTabs) {
        return null;
      }
      base.stack ??= base.uid;
      save([at]);
      return { ...stored, ...rectOf(base), stack: base.stack };
    },
    settle() {
      if (!app.settings.pageTabs) {
        spread();
        return;
      }
      for (const [id, own] of [...under]) {
        if (frontIn(own.stack) === undefined) {
          front(id);
        }
      }
      front(tabs.selectedId());
    },
    stay(ids) {
      const next = heir(ids);
      if (next !== undefined) {
        app.select(next);
      }
    },
    pick(target, host) {
      const value = target.closest("[data-tab]").dataset.tab;
      if (target.closest(".cv-tab-shut")) {
        app.commands.deleteItems([Number(value)]);
        return;
      }
      if (value === "all") {
        app.menu.tabs(members(host), target.closest("[data-tab]"));
        return;
      }
      if (value !== "new") {
        app.select(Number(value));
        return;
      }
      app.joining = host;
      tabs.open();
      app.joining = null;
    },
  };
}
