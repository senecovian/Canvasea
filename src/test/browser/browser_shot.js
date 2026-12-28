"use strict";

async function shot(dir, name) {
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 400)));
  const bitmap = await window.browsingContext.currentWindowGlobal.drawSnapshot(null, 1, "white");
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  await IOUtils.write(PathUtils.join(dir, `${name}.png`), new Uint8Array(await blob.arrayBuffer()));
}

add_task(async function screenshots() {
  const dir = Services.env.get("CANVASEA_SHOTS");
  if (!dir) {
    ok(true, "screenshots disabled");
    return;
  }
  const app = await setup();
  await SpecialPowers.pushPrefEnv({ set: [["ui.systemUsesDarkTheme", 0]] });
  const pages = [];
  for (const [title, color] of [["Design", "#ffe9e3"], ["Docs", "#e6f0ff"], ["Mail", "#e9f8ec"], ["News", "#fff6db"], ["Music", "#f3e8ff"]]) {
    pages.push(await addPage(title, color));
  }
  await app.transition.open();
  app.model.selection = new Set([pages[0], pages[1]].map(t => app.tabs.idOf(t)));
  app.commands.group();
  app.render();
  app.commands.tidy();
  app.commands.clearSelection();
  await shot(dir, "canvas");
  app.model.selection = new Set([app.tabs.idOf(pages[2])]);
  app.render();
  app.commands.actualSize();
  await shot(dir, "selected");
  await SpecialPowers.pushPrefEnv({ set: [["ui.systemUsesDarkTheme", 1]] });
  app.commands.fitAll();
  await shot(dir, "dark");
  await app.transition.close(app.tabs.idOf(pages[3]));
  await shot(dir, "focused");
  ok(true, `screenshots written to ${dir}`);
});
