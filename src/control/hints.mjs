import { openImport } from "../bridge/import.mjs";
import { loadHint, saveHint } from "../bridge/settings.mjs";
import { advance, hintText } from "../core/hints.mjs";
import { createHint } from "../view/hints.mjs";

export function createHints(app) {
  const { win, stage, model } = app;
  const mod = /Mac/.test(win.navigator.platform) ? "⌘" : "Ctrl";
  let step = loadHint();

  const set = next => {
    if (next !== step) {
      step = next;
      saveHint(step);
    }
  };

  const update = () => {
    const linked = [...model.cards.values()].some(c => c.from);
    set(advance(step, { browsing: app.browsing, linked }));
    view.show(hintText(step, app.browsing, mod), step === 0);
  };

  const view = createHint(win.document, {
    importData: () => openImport(win),
    dismiss() {
      set(step + 1);
      update();
    },
  });
  stage.over.append(view.el);
  return update;
}
