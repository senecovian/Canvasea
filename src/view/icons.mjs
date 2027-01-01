const PATHS = {
  tab: "M3 3h10v10H3zM8 6v4M6 8h4",
  note: "M3 3h10v6.5L9.5 13H3zM13 9.5H9.5V13",
  minus: "M3.5 8h9",
  plus: "M3.5 8h9M8 3.5v9",
  left: "M10 3.5L5.5 8l4.5 4.5",
  right: "M6 3.5L10.5 8L6 12.5",
  frame: "M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10",
  find: "M7 2.5a4.5 4.5 0 1 0 .01 0zM10.3 10.3l3.2 3.2",
  tidy: "M2.5 2.5H7V7H2.5zM9 2.5h4.5V7H9zM2.5 9H7v4.5H2.5zM9 9h4.5v4.5H9z",
  help: "M5.5 6a2.5 2.5 0 1 1 3.6 2.2C8.3 8.6 8 9 8 9.8M8 12.7v.1",
  settings: "M2 5h6.5M12.5 5H14M2 11h1.5M7.5 11H14M10.5 3a2 2 0 1 0 .01 0zM5.5 9a2 2 0 1 0 .01 0z",
  more: "M3.5 7.6v.8M8 7.6v.8M12.5 7.6v.8",
  group: "M2.5 2.5h7.5V10H2.5zM12.5 6h1v7.5H6v-1",
  ungroup: "M2.5 2.5H7V7H2.5zM9 9h4.5v4.5H9z",
  text: "M3 4h10M8 4v9",
  font: "M1.5 13L5 4l3.5 9M2.8 10h4.4M10 13l2.2-5.5L14.5 13M10.8 11.2h2.9",
  pen: "M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12z",
  marker: "M4 10l6-7 3 3-6 7H4zM3 14h9",
  eraser: "M6 13l-3-3 7-7 4 4-6 6H6zM6 7l4 4M8 13h6",
  line: "M3 13L13 3",
  arrow: "M3 13L13 3M7 3h6v6",
  rect: "M3 4h10v8H3z",
  ellipse: "M8 3a6 5 0 1 0 .01 0z",
  neat: "M2.5 13.5L9 7M11.5 2v5M9 4.5h5M12.5 10v3M11 11.5h3",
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
