import { CHOICES } from "./toolbar.mjs";

const ON = [[true, "On"], [false, "Off"]];

export const SETTINGS = [
  { key: "theme", section: "Look", label: "Theme", fallback: "auto", options: [["auto", "System"], ["light", "Light"], ["dark", "Dark"]] },
  { key: "backdrop", section: "Look", label: "Background", fallback: "system", options: [["system", "System"], ["mint", "Mint"], ["sand", "Sand"], ["sky", "Sky"], ["slate", "Slate"], ["theme", "Theme"]] },
  { key: "picture", section: "Look", label: "Theme picture", fallback: "fill", options: [["fill", "Fill"], ["repeat", "Repeat"]] },
  { key: "grid", section: "Look", label: "Grid", fallback: "dots", options: [["dots", "Dots"], ["lines", "Lines"], ["none", "None"]] },
  { key: "accent", section: "Look", label: "Accent", swatch: true, fallback: "#0a84ff", options: [["#0a84ff", "Blue"], ["#8e4ec6", "Purple"], ["#e93d82", "Pink"], ["#f76b15", "Orange"], ["#30a46c", "Green"], ["#6b7280", "Gray"]] },
  { key: "tabs", section: "Look", label: "Tab bar", fallback: "hide", options: [["hide", "Hide"], ["auto", "Auto"], ["show", "Show"]] },
  { key: "zoom", section: "Canvas", label: "Page zoom", fallback: 85, options: [[70, "70%"], [80, "80%"], [85, "85%"], [90, "90%"], [100, "100%"]] },
  { key: "loop", section: "Canvas", label: "Loop cursor when panning", fallback: true, options: ON },
  { key: "edgePan", section: "Canvas", label: "Pan at edges when dragging", fallback: true, options: ON },
  { key: "farClick", section: "Canvas", label: "Click pages when zoomed out", fallback: true, options: ON },
  { key: "wheel", section: "Canvas", label: "Scroll on empty canvas", fallback: "pan", options: [["pan", "Pan"], ["zoom", "Zoom"]] },
  { key: "holdZoom", section: "Canvas", label: "Hold wheel and scroll to zoom", fallback: true, options: ON },
  { key: "snap", section: "Canvas", label: "Snap to line up", fallback: true, options: ON },
  { key: "minimap", section: "Canvas", label: "Map when zoomed out", fallback: true, options: ON },
  { key: "arrows", section: "Canvas", label: "Link arrows", fallback: true, options: ON },
  { key: "toolbar", section: "Toolbar", label: "Show", fallback: "auto", options: [["auto", "Auto-hide"], ["show", "Always"], ["hide", "Hidden"]] },
  { key: "toolbarPlace", section: "Toolbar", label: "Position", fallback: "bottom", options: [["bottom", "Bottom"], ["top", "Top"]] },
  { key: "toolbarLayout", section: "Toolbar", label: "Layout", fallback: "pieces", options: [["pieces", "Pieces"], ["one", "One bar"]] },
  { key: "toolbarLabels", section: "Toolbar", label: "Labels", fallback: "main", options: [["main", "Main buttons"], ["all", "All"], ["icons", "Icons only"]] },
  { key: "toolbarSize", section: "Toolbar", label: "Size", fallback: "medium", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] },
  { key: "toolbarHidden", section: "Toolbar", label: "Buttons", fallback: "closeAll,help", parts: CHOICES },
  { key: "pageButtons", section: "Browser", label: "Page buttons", fallback: "always", options: [["always", "Always"], ["hover", "On hover"], ["hide", "Hidden"]] },
  { key: "live", section: "Browser", label: "Live pages", fallback: 10, options: [[4, "4"], [10, "10"], [20, "20"]] },
  { key: "ghost", section: "Browser", label: "Restore after closing", fallback: 1, count: { max: 86400, unit: "seconds, 0 = off" } },
  { key: "undoBar", section: "Browser", label: "Undo message", fallback: false, options: ON },
  { key: "updates", section: "Browser", label: "Auto update", fallback: true, options: ON },
  { key: "channel", section: "Browser", label: "Update channel", fallback: "stable", options: [["stable", "Stable"], ["nightly", "Nightly"]] },
];

export const valid = (key, value) => {
  const setting = SETTINGS.find(s => s.key === key);
  if (setting.count) {
    return Number.isInteger(value) && value >= 0 ? Math.min(value, setting.count.max) : setting.fallback;
  }
  if (setting.parts) {
    return typeof value === "string" ? setting.parts.map(([id]) => id).filter(id => value.split(",").includes(id)).join() : setting.fallback;
  }
  return setting.options.some(([option]) => option === value) ? value : setting.fallback;
};
