export function h(doc, tag, attrs = {}, ...kids) {
  const el = doc.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    el.setAttribute(name, value);
  }
  el.append(...kids);
  return el;
}

export function place(el, { x, y, w, h: height }) {
  el.style.translate = `${x}px ${y}px`;
  el.style.width = `${w}px`;
  el.style.height = `${height}px`;
}

export function setText(el, text) {
  if (el.textContent !== text) {
    el.textContent = text;
  }
}
