import { bounds, intersects, spanning, toWorld } from "../core/geometry.mjs";
import { CARD, dropTarget, groupRect } from "../core/layout.mjs";
import { select } from "../core/model.mjs";
import { NOTE } from "../core/notes.mjs";
import { snap } from "../core/snap.mjs";
import { HEAD, project, viewport } from "../core/view.mjs";
import { keepIn } from "../core/wrap.mjs";
import { createTabDrag } from "./tabdrag.mjs";

const SNAP_PX = 7;

export function createGestures(app) {
  const { model, tabs, stage, items, notes } = app;

  const regroup = moved => {
    const all = tabs.groups();
    const groups = all.map(g => ({
      id: g.id,
      rect: groupRect(g.members.filter(id => !moved.includes(id)).map(id => model.cards.get(id)).filter(Boolean)),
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

  const tabDrag = createTabDrag(app, regroup);

  return {
    tear: tabDrag.tear,
    pan() {
      let [px, py] = [0, 0];
      return {
        loop: true,
        move(dx, dy) {
          const { x, y, k } = model.camera;
          app.camera.move({ k, x: x + dx - px, y: y + dy - py });
          [px, py] = [dx, dy];
        },
      };
    },

    marquee(from) {
      const base = [...model.selection];
      const anchor = { ...toWorld(model.camera, from.x, from.y), w: 0, h: 0 };
      return {
        scroll: true,
        move(dx, dy) {
          const start = project(model.camera, anchor);
          const box = spanning(start, { x: start.x + dx, y: start.y + dy });
          stage.setMarquee(box);
          const world = { ...toWorld(model.camera, box.x, box.y), w: box.w / model.camera.k, h: box.h / model.camera.k };
          select(model, [...base, ...items.all().filter(i => intersects(world, i.rect)).map(i => i.id)]);
          app.schedule();
        },
        end: () => stage.setMarquee(null),
      };
    },

    move(ids, rejoin, click) {
      const done = app.history.track();
      const mover = items.mover(ids);
      const start = bounds(ids.map(items.rect).filter(Boolean).map(({ x, y, w, h }) => ({ x, y, w, h })));
      const { w, h } = stage.size();
      const { k } = model.camera;
      const still = items.all().filter(i => i.kind !== "ink" && !ids.includes(i.id)).map(i => i.rect);
      const area = start && app.settings.edgePan ? { ...project(model.camera, start), top: ids.some(id => model.cards.has(id)) ? HEAD.rise : 0 } : null;
      return {
        scroll: true,
        area,
        move(dx, dy, event, panning) {
          let x = dx / k;
          let y = dy / k;
          if (app.settings.snap && start && !event.altKey && !panning) {
            const seen = viewport(model.camera, w, h);
            const others = still.filter(rect => intersects(seen, rect));
            const pull = snap({ ...start, x: start.x + x, y: start.y + y }, others, SNAP_PX / k);
            x += pull.dx;
            y += pull.dy;
            stage.setGuides(model.camera, pull.guides);
          } else {
            stage.setGuides(model.camera, []);
          }
          if (area) {
            const held = keepIn(area, project(model.camera, { ...start, x: start.x + x, y: start.y + y }), { width: w, height: h });
            x += held.x / k;
            y += held.y / k;
          }
          mover(x, y);
          if (rejoin) {
            tabDrag.over(ids, event);
          }
          if (!panning) {
            app.relayout();
          }
        },
        end(dropped) {
          stage.setGuides(model.camera, []);
          if (tabDrag.join(ids, dropped)) {
            done();
            app.render();
            return;
          }
          if (rejoin) {
            regroup(ids.filter(id => model.cards.has(id)));
          }
          app.glide(() => {
            items.save([...ids, ...items.makeRoom(ids)]);
            done();
            app.render();
          });
        },
        click,
      };
    },

    resize(id) {
      const done = app.history.track();
      const item = items.rect(id);
      const { w, h } = item;
      const min = model.cards.has(id) ? CARD : NOTE;
      const picture = notes.get(id)?.image;
      return {
        scroll: true,
        move(dx, dy, event, panning) {
          if (model.cards.has(id)) {
            item.fit = false;
          }
          item.w = Math.round(Math.max(min.minW, w + dx / model.camera.k));
          item.h = picture ? Math.round(((h - NOTE.head) * item.w) / w) + NOTE.head : Math.round(Math.max(min.minH, h + dy / model.camera.k));
          if (!panning) {
            app.relayout();
          }
        },
        end() {
          app.glide(() => {
            const pushed = model.cards.has(id) ? items.separate([...model.cards.keys()].filter(other => other !== id)) : [];
            items.save([id, ...pushed]);
            done();
            app.layout();
          });
        },
      };
    },
  };
}
