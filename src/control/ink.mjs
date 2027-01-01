import { saveBoards } from "../bridge/boards.mjs";
import { inkOf, sizeOf } from "../core/brush.mjs";
import { neat } from "../core/neat.mjs";
import { commit, SHEET } from "../core/notes.mjs";
import { extend, startStroke, touches } from "../core/strokes.mjs";

export function createInk(app) {
  const { win, notes } = app;
  let live = null;
  let frame = 0;

  const redraw = () => {
    frame ||= win.requestAnimationFrame(() => {
      frame = 0;
      if (live) {
        notes.draw(live.id);
      }
    });
  };

  const wipe = (x, y) => {
    const strokes = notes.strokes();
    const left = strokes.filter(s => s.tool === "eraser" || !touches(s, x, y, live.reach));
    if (left.length !== strokes.length) {
      notes.setStrokes(left);
    }
  };

  return {
    live: id => (live?.id === id ? (live.stroke ?? null) : null),
    begin(id, x, y, pressure, scale = 1) {
      const { brush } = app.paint;
      const size = Math.round(sizeOf(brush) * scale * 10) / 10;
      live = { id, scale, done: id === SHEET ? app.history.track() : null };
      if (id === SHEET && brush.name === "eraser") {
        live.reach = size * 2.5;
        wipe(x, y);
      } else {
        live.stroke = startStroke(brush.name, inkOf(brush), size, x, y, pressure);
      }
      redraw();
    },
    extend(x, y, pressure, snap) {
      if (!live) {
        return;
      }
      if (live.stroke) {
        extend(live.stroke, x, y, pressure, snap);
      } else {
        wipe(x, y);
      }
      redraw();
    },
    end() {
      if (!live) {
        return;
      }
      const { id, scale, done } = live;
      const stroke = live.stroke && app.paint.brush.neat ? neat(live.stroke, scale) : live.stroke;
      live = null;
      const note = notes.get(id);
      if (stroke && id === SHEET) {
        notes.setStrokes([...notes.strokes(), stroke]);
      } else if (stroke && note) {
        commit(note, notes.history(id), [...note.strokes, stroke]);
      }
      done?.();
      saveBoards();
      notes.layout();
    },
  };
}
