import { contains, toWorld } from "../core/geometry.mjs";
import { headBox, holds, project } from "../core/view.mjs";

export function createTabDrag(app, regroup) {
  const { model, stage } = app;
  let target = null;

  const aim = (ids, event) => {
    const point = stage.local(event);
    const over = ([id, view]) => !ids.includes(id) && model.cards.has(id) && view.head.checkVisibility() && contains(headBox(project(model.camera, model.cards.get(id))), point.x, point.y);
    const next = app.settings.pageTabs ? ([...app.cards].filter(over).sort(([a], [b]) => model.cards.get(b).z - model.cards.get(a).z)[0]?.[0] ?? null) : null;
    if (next !== target) {
      app.cards.get(target)?.head.classList.remove("cv-target");
      app.cards.get(next)?.head.classList.add("cv-target");
      target = next;
    }
    return point;
  };

  const release = () => {
    const at = target;
    app.cards.get(at)?.head.classList.remove("cv-target");
    target = null;
    return at;
  };

  return {
    over(ids, event) {
      if (ids.length && ids.every(id => model.cards.has(id))) {
        aim(ids, event);
      }
    },
    join(ids, dropped) {
      const at = release();
      if (at === null || !dropped) {
        return false;
      }
      app.stacks.join(ids.flatMap(app.stacks.members), at);
      return true;
    },
    tear(event) {
      const tab = event.target.closest(".cv-tab-go")?.parentNode;
      if (!tab) {
        return null;
      }
      const id = Number(tab.dataset.tab);
      const from = app.stacks.frontOf(id);
      const chip = tab.cloneNode(true);
      chip.classList.add("cv-chip");
      let point = null;
      return {
        move(dx, dy, now) {
          point = aim([], now);
          chip.style.translate = `${point.x}px ${point.y}px`;
          if (!chip.isConnected) {
            stage.over.append(chip);
          }
        },
        end(dropped) {
          chip.remove();
          const at = release();
          if (!dropped || at === from || !app.tabs.get(id)) {
            return;
          }
          app.history.run(() => {
            if (at === null) {
              app.stacks.tear(id, toWorld(model.camera, point.x, point.y));
              regroup([id]);
            } else {
              app.stacks.join([id], at);
            }
          });
          app.select(id);
          app.render();
          const { w, h } = stage.size();
          if (app.browsing || !holds(model.camera, model.cards.get(app.stacks.frontOf(id)), w, h)) {
            app.camera.focus(id, app.browsing ? undefined : model.camera.k);
          }
        },
      };
    },
  };
}
