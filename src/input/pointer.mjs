import { intersects, spanning, toWorld } from "../core/geometry.mjs";
import { CARD, dropTarget, groupRect } from "../core/layout.mjs";
import { select, toggle } from "../core/model.mjs";

const SLOP = 4;

export function attachPointer(app) {
  const { model, tabs, stage } = app;
  const { host, under } = stage;
  let drag = null;

  const idFrom = el => Number(el.closest("[data-id]")?.dataset.id);
  const groupFrom = el => el.closest(".cv-group")?.dataset.group;

  const pan = () => {
    const start = model.camera;
    return { move: (dx, dy) => app.camera.set({ ...start, x: start.x + dx, y: start.y + dy }) };
  };

  const marquee = from => {
    const base = [...model.selection];
    return {
      move(dx, dy) {
        const box = spanning(from, { x: from.x + dx, y: from.y + dy });
        stage.setMarquee(box);
        const world = { ...toWorld(model.camera, box.x, box.y), w: box.w / model.camera.k, h: box.h / model.camera.k };
        const hit = [...model.cards].filter(([, c]) => intersects(world, c)).map(([id]) => id);
        select(model, [...base, ...hit]);
        app.schedule();
      },
      end: () => stage.setMarquee(null),
    };
  };

  const regroup = moved => {
    const all = tabs.groups();
    const groups = all.map(g => ({
      id: g.id,
      rect: groupRect(g.members.filter(id => !moved.includes(id)).map(id => model.cards.get(id))),
    }));
    for (const id of moved) {
      const current = all.find(g => g.members.includes(id))?.id ?? null;
      if (current && !groups.find(g => g.id === current).rect) {
        continue;
      }
      const target = dropTarget(model.cards.get(id), groups);
      if (target === current) {
        continue;
      }
      if (target) {
        tabs.join(id, target);
      } else {
        tabs.leave(id);
      }
    }
  };

  const moveCards = (ids, rejoin, click) => {
    const start = ids.map(id => [id, { ...model.cards.get(id) }]);
    return {
      move(dx, dy) {
        for (const [id, o] of start) {
          Object.assign(model.cards.get(id), { x: o.x + dx / model.camera.k, y: o.y + dy / model.camera.k });
        }
        app.layout();
      },
      end() {
        if (rejoin) {
          regroup(ids);
        }
        app.save(ids);
        app.render();
      },
      click,
    };
  };

  const resize = id => {
    const card = model.cards.get(id);
    const { w, h } = card;
    card.fit = false;
    return {
      move(dx, dy) {
        card.w = Math.round(Math.max(CARD.minW, w + dx / model.camera.k));
        card.h = Math.round(Math.max(CARD.minH, h + dy / model.camera.k));
        app.layout();
      },
      end: () => app.save([id]),
    };
  };

  const begin = (event, target) => {
    if (event.button === 1 || app.spaceHeld) {
      return pan();
    }
    if (target.closest(".cv-size")) {
      return resize(idFrom(target));
    }
    if (target.closest(".cv-head, .cv-shield")) {
      const id = idFrom(target);
      if (event.shiftKey || event.ctrlKey) {
        toggle(model, id);
      } else if (!model.selection.has(id)) {
        select(model, [id]);
      }
      app.select(id);
      app.render();
      const far = target.closest(".cv-shield") && !event.shiftKey && !event.ctrlKey;
      const ids = model.selection.has(id) ? [...model.selection] : [];
      return moveCards(ids, true, far ? () => app.camera.focus(id) : null);
    }
    if (target.closest(".cv-group")) {
      const members = tabs.groups().find(g => g.id === groupFrom(target))?.members ?? [];
      select(model, members);
      app.render();
      return moveCards(members, false);
    }
    under.focus();
    if (event.shiftKey) {
      return marquee(stage.local(event));
    }
    model.selection.clear();
    app.render();
    return pan();
  };

  const ours = target => target.closest("#canvasfox, #canvasfox-top");

  host.addEventListener("dragstart", event => ours(event.target) && event.preventDefault());

  host.addEventListener("pointerdown", event => {
    const { target, button } = event;
    if (button > 1 || !ours(target) || target.closest(".cv-hud, .cv-panel, .cv-hint, .cv-paintbar, button, [contenteditable=plaintext-only]")) {
      return;
    }
    if (target.closest(".cv-note") && button === 0 && !app.spaceHeld) {
      return;
    }
    event.preventDefault();
    app.camera.stop();
    drag = { x: event.clientX, y: event.clientY, pointer: event.pointerId, moved: false, ...begin(event, target) };
    host.classList.add("cv-held");
  });

  host.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.pointer) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < SLOP) {
        return;
      }
      drag.moved = true;
      host.setPointerCapture(event.pointerId);
      host.classList.add("cv-dragging");
    }
    drag.move(dx, dy);
  });

  const finish = () => {
    if (drag?.moved) {
      drag.end?.();
    } else {
      drag?.click?.();
    }
    host.classList.remove("cv-dragging", "cv-held");
    drag = null;
  };
  host.addEventListener("pointerup", finish);
  host.addEventListener("pointercancel", finish);

  host.addEventListener("click", event => {
    const { target } = event;
    const cmd = target.closest("[data-cmd]")?.dataset.cmd;
    const zoom = target.closest("[data-zoom]")?.dataset.zoom;
    if (cmd) {
      app.commands[cmd]();
    } else if (zoom !== undefined) {
      app.commands.pageZoom(idFrom(target), Number(zoom));
    } else if (target.closest(".cv-close")) {
      app.commands.closeSelected([idFrom(target)]);
    } else if (target.closest(".cv-dot")) {
      tabs.recolor(groupFrom(target));
    }
  });

  host.addEventListener("dblclick", event => {
    const { target } = event;
    if (!ours(target) || target.closest(".cv-hud, .cv-panel, .cv-note, .cv-paintbar, button")) {
      return;
    }
    if (target.closest(".cv-head")) {
      app.camera.focus(idFrom(target));
    } else if (target.closest(".cv-group-head")) {
      const id = groupFrom(target);
      app.groups.get(id).rename(label => {
        if (label !== null) {
          tabs.rename(id, label);
        }
        under.focus();
        app.schedule();
      });
    } else if (target === under && !app.notes.drawing) {
      app.commands.newTab(stage.local(event));
    }
  });
}
