export function openMenu(win, items, event, anchor) {
  const doc = win.document;
  const make = tag => doc.createXULElement(tag);
  const build = (popup, list) => {
    for (const item of list) {
      if (!item) {
        popup.append(make("menuseparator"));
        continue;
      }
      const [label, action, off, keys, { icon, now } = {}] = item;
      const nested = Array.isArray(action);
      const node = make(nested ? "menu" : "menuitem");
      node.setAttribute("label", label);
      if (keys) {
        node.setAttribute("acceltext", keys);
      }
      if (icon) {
        node.classList.add("menuitem-iconic", "menuitem-with-favicon");
        node.setAttribute("image", icon);
      }
      if (now) {
        node.setAttribute("default", "true");
      }
      if (off) {
        node.setAttribute("disabled", "true");
      }
      if (nested) {
        const inner = make("menupopup");
        build(inner, action);
        node.append(inner);
      } else {
        node.addEventListener("command", action);
      }
      popup.append(node);
    }
  };
  const popup = make("menupopup");
  popup.id = "canvasfox-menu";
  build(popup, items);
  doc.getElementById("canvasfox-menu")?.remove();
  doc.getElementById("mainPopupSet").append(popup);
  popup.addEventListener("popuphidden", e => e.target === popup && win.setTimeout(() => popup.remove()));
  if (anchor) {
    popup.openPopup(anchor.el, { position: anchor.position, triggerEvent: event });
  } else {
    popup.openPopupAtScreen(event.screenX, event.screenY, true, event);
  }
  return popup;
}
