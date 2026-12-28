import { clamp, zoomAt } from "../core/geometry.mjs";

export function attachWheel(app) {
  const { model, stage } = app;
  stage.root.addEventListener(
    "wheel",
    event => {
      event.preventDefault();
      if (app.state === "closing") {
        return;
      }
      app.transition.stop();
      const unit = event.deltaMode === 1 ? 16 : 1;
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      if (event.ctrlKey || event.metaKey) {
        const { x, y } = stage.local(event);
        app.setCamera(zoomAt(model.camera, x, y, Math.exp(-clamp(dy, -40, 40) * 0.006)));
      } else {
        app.setCamera({ ...model.camera, x: model.camera.x - dx, y: model.camera.y - dy });
      }
      model.home = model.camera;
      app.saveCameraSoon();
    },
    { passive: false }
  );
}
