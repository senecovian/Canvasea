import { intersects, spanning, toWorld } from "../core/geometry.mjs";
import { CARD, dropTarget, groupRect } from "../core/layout.mjs";
import { raise, select, toggle } from "../core/model.mjs";

const SLOP = 4;

export function attachPointer(app) {
  const { model, tabs, stage } = app;
  const { root } = stage;
  let drag = null;

  const idFrom = el => Number(el.closest(".cv-card")?.dataset.id);
  const groupFrom = el => el.closest(".cv-group")?.dataset.group;
  const origins = ids => ids.map(id => [id, { ...model.cards.get(id) }]);

  const pan = () => {
    const start = model.camera;
    return {
      move: (dx, dy) => {
        app.setCamera({ ...start, x: start.x + dx, y: start.y + dy });
        model.home = model.camera;
      },
      end: app.saveCameraSoon,
      cursor: "cv-panning",
    };
  };

  const marquee = (from, additive) => {
    const base = additive ? [...model.selection] : [];
    return {
      move: (dx, dy) => {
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

  const moveCards = (ids, rejoin) => {
    const start = origins(ids);
    return {
      move: (dx, dy) => {
        for (const [id, o] of start) {
          const card = model.cards.get(id);
          card.x = o.x + dx / model.camera.k;
          card.y = o.y + dy / model.camera.k;
          app.cards.get(id).setRect(card);
        }
        app.renderGroups();
      },
      end: () => {
        if (rejoin) {
          regroup(ids);
          stage.settle();
        }
        app.save(ids);
        app.render();
      },
      cursor: "cv-moving",
    };
  };

  const resize = id => {
    const card = model.cards.get(id);
    const { w, h } = card;
    return {
      move: (dx, dy) => {
        card.w = Math.max(CARD.minW, w + dx / model.camera.k);
        card.h = Math.max(CARD.minH, h + dy / model.camera.k);
        app.cards.get(id).setRect(card);
        app.renderGroups();
      },
      end: () => {
        app.save([id]);
        app.refresh(id);
      },
      cursor: "cv-resizing",
    };
  };

  const begin = (event, target) => {
    if (event.button === 1 || app.spaceHeld) {
      return pan();
    }
    if (target.closest(".cv-card")) {
      const id = idFrom(target);
      if (target.closest(".cv-size")) {
        return resize(id);
      }
      if (event.shiftKey || event.ctrlKey) {
        toggle(model, id);
      } else if (!model.selection.has(id)) {
        select(model, [id]);
      }
      raise(model, id);
      app.render();
      return moveCards(model.selection.has(id) ? [...model.selection] : [], true);
    }
    if (target.closest(".cv-group")) {
      const members = tabs.groups().find(g => g.id === groupFrom(target))?.members ?? [];
      select(model, members);
      app.render();
      return moveCards(members, false);
    }
    if (event.shiftKey) {
      return marquee(stage.local(event), true);
    }
    app.commands.clearSelection();
    return pan();
  };

  root.addEventListener("pointerdown", event => {
    const { target, button } = event;
    if (app.state === "closing" || button > 1 || target.closest(".cv-hud, .cv-close, .cv-dot, [contenteditable=plaintext-only]")) {
      return;
    }
    event.preventDefault();
    root.focus();
    app.transition.stop();
    drag = { x: event.clientX, y: event.clientY, pointer: event.pointerId, moved: false, ...begin(event, target) };
  });

  root.addEventListener("pointermove", event => {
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
      root.setPointerCapture(event.pointerId);
      if (drag.cursor) {
        root.classList.add(drag.cursor);
      }
    }
    drag.move(dx, dy);
  });

  const finish = () => {
    if (drag?.moved) {
      drag.end();
      root.classList.remove("cv-panning", "cv-moving", "cv-resizing");
    }
    drag = null;
  };
  root.addEventListener("pointerup", finish);
  root.addEventListener("pointercancel", finish);

  root.addEventListener("click", event => {
    const { target } = event;
    const cmd = target.closest("[data-cmd]")?.dataset.cmd;
    if (cmd) {
      if (cmd !== "newTab") {
        root.focus();
      }
      app.commands[cmd]();
    } else if (target.closest(".cv-close")) {
      app.commands.closeSelected([idFrom(target)]);
    } else if (target.closest(".cv-dot")) {
      tabs.recolor(groupFrom(target));
    }
  });

  root.addEventListener("dblclick", event => {
    const { target } = event;
    if (target.closest(".cv-hud, button")) {
      return;
    }
    if (target.closest(".cv-card")) {
      app.transition.close(idFrom(target));
    } else if (target.closest(".cv-group-head")) {
      const id = groupFrom(target);
      app.groups.get(id).rename(label => {
        if (label !== null) {
          tabs.rename(id, label);
        }
        root.focus();
        app.schedule();
      });
    } else if (!target.closest(".cv-group")) {
      app.commands.newTab(stage.local(event));
    }
  });
}
