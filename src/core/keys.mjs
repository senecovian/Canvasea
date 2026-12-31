export const ACTIONS = [
  { id: "toggle", label: "Step out to the canvas, and back", keys: ["Ctrl+Shift+Space"], everywhere: true },
  { id: "find", label: "Find a page, note or command", keys: ["/", "Ctrl+Shift+L"], everywhere: true },
  { id: "newTab", label: "New tab", keys: ["N"] },
  { id: "newNote", label: "New note", keys: ["M"] },
  { id: "draw", label: "Draw on the canvas", keys: ["D"] },
  { id: "paste", label: "Paste text, a picture or a link", keys: ["Ctrl+V"] },
  { id: "undo", label: "Undo", keys: ["Ctrl+Z"] },
  { id: "redo", label: "Redo", keys: ["Ctrl+Y", "Ctrl+Shift+Z"] },
  { id: "reopenTab", label: "Reopen closed tab", keys: ["Ctrl+Shift+T"] },
  { id: "why", label: "Add a note to a page", keys: ["W"] },
  { id: "selectAll", label: "Select everything", keys: ["Ctrl+A"] },
  { id: "deleteSelected", label: "Delete or close selection", keys: ["Delete", "Backspace"] },
  { id: "duplicate", label: "Duplicate selection", keys: ["Ctrl+D"] },
  { id: "copyMarkdown", label: "Copy as Markdown", keys: ["Ctrl+C"] },
  { id: "group", label: "Group selected pages", keys: ["G"] },
  { id: "ungroup", label: "Ungroup selected pages", keys: ["Shift+G"] },
  { id: "tidy", label: "Tidy the canvas", keys: ["T"] },
  { id: "overview", label: "See everything", keys: ["F"] },
  { id: "actual", label: "Page zoom or full size", keys: ["0"] },
  { id: "zoomIn", label: "Zoom in", keys: ["+", "="] },
  { id: "zoomOut", label: "Zoom out", keys: ["-"] },
  { id: "enter", label: "Go to the selected page", keys: ["Enter"] },
  { id: "settings", label: "Canvas settings", keys: [","] },
  { id: "help", label: "Keyboard shortcuts", keys: ["?"] },
];

const known = new Set(ACTIONS.map(a => a.id));
const MODIFIERS = new Set(["Control", "Shift", "Alt", "Meta", "AltGraph", "OS"]);

const FOREIGN = /^(?!\p{Script=Latin})\p{L}$/u;
const SIGNS = { BracketLeft: "[", BracketRight: "]", Comma: ",", Period: "." };

export const latin = ({ key, code }) => (FOREIGN.test(key) ? (/^Key([A-Z])$/.exec(code)?.[1].toLowerCase() ?? SIGNS[code] ?? key) : key);

export function combo({ key: typed, code, ctrlKey, metaKey, altKey, shiftKey }) {
  const key = typed && latin({ key: typed, code });
  if (!key || MODIFIERS.has(key) || key === "Dead" || key === "Process") {
    return null;
  }
  const space = code === "Space" || key === " ";
  const name = space ? "Space" : key.length === 1 ? key.toUpperCase() : key;
  const letter = name.length > 1 || name.toLowerCase() !== name;
  return `${ctrlKey || metaKey ? "Ctrl+" : ""}${altKey ? "Alt+" : ""}${shiftKey && letter ? "Shift+" : ""}${name}`;
}

export const anywhere = (id, name) => /^(Ctrl|Alt)\+/.test(name) && ACTIONS.some(a => a.id === id && a.everywhere);

export const bindable = name => !!name && !["Escape", "Tab", "Space"].includes(name.split("+").at(-1)) && !/^Arrow/.test(name.split("+").at(-1));

export function parseKeys(text) {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(text)).filter(([id, name]) => known.has(id) && typeof name === "string"));
  } catch {
    return {};
  }
}

export function keymap(custom = {}) {
  const map = new Map();
  for (const { id, keys } of ACTIONS) {
    if (!custom[id]) {
      keys.forEach(name => map.set(name, id));
    }
  }
  for (const [id, name] of Object.entries(custom)) {
    map.set(name, id);
  }
  return map;
}

export const keysOf = (map, id) => [...map].filter(([, action]) => action === id).map(([name]) => name);

export const showKey = (name, mac) => (mac ? name.replace("Ctrl+", "\u2318").replace("Alt+", "\u2325").replace("Shift+", "\u21e7") : name);
