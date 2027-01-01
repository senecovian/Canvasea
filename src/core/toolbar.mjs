import { clamp } from "./geometry.mjs";
import { HEAD } from "./view.mjs";

export const PIECES = { create: "Create", pages: "Pages", view: "View", arrange: "Arrange", selection: "Selection", more: "More" };

export const BUTTONS = [
  { id: "newTab", piece: "create", name: "New", title: "New tab", icon: "tab", main: true },
  { id: "newNote", piece: "create", name: "Note", title: "New note", icon: "note", main: true },
  { id: "draw", piece: "create", name: "Draw", title: "Draw on the canvas", icon: "pen", main: true },
  { id: "previousPage", piece: "pages", name: "", title: "Previous page", icon: "left", unit: "pages", keys: "Ctrl+PageUp" },
  { id: "pageList", piece: "pages", name: "", title: "All pages", unit: "pages" },
  { id: "nextPage", piece: "pages", name: "", title: "Next page", icon: "right", unit: "pages", keys: "Ctrl+PageDown" },
  { id: "overview", piece: "pages", name: "Overview", title: "See everything", icon: "frame" },
  { id: "zoomOut", piece: "view", name: "", title: "Zoom out", icon: "minus", unit: "zoom" },
  { id: "actual", piece: "view", name: "", title: "Page zoom or full size", unit: "zoom" },
  { id: "zoomIn", piece: "view", name: "", title: "Zoom in", icon: "plus", unit: "zoom" },
  { id: "find", piece: "view", name: "Find", title: "Find a page, note or command", icon: "find" },
  { id: "tidy", piece: "arrange", name: "Tidy", title: "Tidy the canvas", hint: "Right-click for more layouts", icon: "tidy" },
  { id: "help", piece: "more", name: "Shortcuts", title: "Keyboard shortcuts", icon: "help" },
  { id: "settings", piece: "more", name: "Settings", title: "Canvas settings", icon: "settings", fixed: true },
  { id: "closeTabs", piece: "more", name: "Close all", title: "Close all tabs", icon: "trash" },
  { id: "more", piece: "more", name: "More", title: "More", icon: "more", fixed: true },
  { id: "group", piece: "selection", name: "Group", title: "Group selected pages", icon: "group", main: true, fixed: true },
  { id: "ungroup", piece: "selection", name: "Ungroup", title: "Ungroup selected pages", icon: "ungroup", main: true, fixed: true },
  { id: "deleteSelected", piece: "selection", name: "Delete", title: "Delete or close selection", icon: "trash", main: true, fixed: true },
];

const UNITS = { pages: "Pages", zoom: "Zoom" };

export const CHOICES = [...new Map(BUTTONS.filter(b => !b.fixed).map(b => [b.unit ?? b.id, b.unit ? UNITS[b.unit] : b.name]))];

export function hiddenButtons(list) {
  const ids = new Set(list.split(","));
  return BUTTONS.filter(b => !b.fixed && ids.has(b.unit ?? b.id));
}

const HEIGHT = { small: 36, medium: 40, large: 48 };
const TOP = 8;

export const barHeight = settings => HEIGHT[settings.toolbarSize];

export const barEnd = settings => (settings.toolbarPlace === "top" ? TOP + barHeight(settings) : 0);

export const headroom = settings => (barEnd(settings) && settings.toolbar !== "hide" ? barEnd(settings) + 4 + HEAD.rise : 0);

export function clearTop(cam, rect, vh, room) {
  const top = rect.y * cam.k + cam.y;
  const below = vh - top - rect.h * cam.k;
  return room ? { ...cam, y: cam.y + clamp(room - top, 0, Math.max(0, below)) } : cam;
}
