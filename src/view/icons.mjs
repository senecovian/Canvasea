const PATHS = {
  text: "M3 4h10M8 4v9",
  font: "M1.5 13L5 4l3.5 9M2.8 10h4.4M10 13l2.2-5.5L14.5 13M10.8 11.2h2.9",
  pen: "M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12z",
  marker: "M4 10l6-7 3 3-6 7H4zM3 14h9",
  eraser: "M6 13l-3-3 7-7 4 4-6 6H6zM6 7l4 4M8 13h6",
  line: "M3 13L13 3",
  arrow: "M3 13L13 3M7 3h6v6",
  rect: "M3 4h10v8H3z",
  ellipse: "M8 3a6 5 0 1 0 .01 0z",
  undo: "M6 3L3 6l3 3M3 6h6a4 4 0 0 1 0 8H7",
  redo: "M10 3l3 3-3 3M13 6H7a4 4 0 0 0 0 8h2",
  clear: "M3 3h10v10H3zM6 6l4 4M10 6l-4 4",
  trash: "M3 5h10M6 5V3h4v2M4.5 5l.7 9h5.6l.7-9",
  pattern: "M2 5h12M2 8h12M2 11h12",
  save: "M8 2v8M4.5 7L8 10.5 11.5 7M3 13h10",
};

export function icon(doc, name) {
  const node = tag => doc.createElementNS("http://www.w3.org/2000/svg", tag);
  const svg = node("svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "cv-glyph");
  const path = node("path");
  path.setAttribute("d", PATHS[name]);
  svg.append(path);
  return svg;
}
