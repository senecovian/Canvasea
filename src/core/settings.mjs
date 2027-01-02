import { CHOICES } from "./toolbar.mjs";

const ON = [[true, "On"], [false, "Off"]];

export const SETTINGS = [
  { key: "theme", section: "Look", label: "Theme", fallback: "auto", options: [["auto", "System"], ["light", "Light"], ["dark", "Dark"]] },
  { key: "backdrop", section: "Look", label: "Background", fallback: "system", options: [["system", "System"], ["mint", "Mint"], ["sand", "Sand"], ["sky", "Sky"], ["slate", "Slate"], ["theme", "Theme"]] },
  { key: "picture", section: "Look", label: "Theme picture", when: ({ backdrop }) => backdrop === "theme", fallback: "fill", options: [["fill", "Fill"], ["repeat", "Repeat"]] },
  { key: "grid", section: "Look", label: "Grid", fallback: "dots", options: [["dots", "Dots"], ["lines", "Lines"], ["none", "None"]] },
  { key: "accent", section: "Look", label: "Accent", swatch: true, fallback: "#0a84ff", options: [["#0a84ff", "Blue"], ["#8e4ec6", "Purple"], ["#e93d82", "Pink"], ["#f76b15", "Orange"], ["#30a46c", "Green"], ["#6b7280", "Gray"]] },
  { key: "wheel", section: "Moving around", label: "Scroll on empty canvas", fallback: "pan", options: [["pan", "Pan"], ["zoom", "Zoom"]] },
  { key: "holdZoom", section: "Moving around", label: "Hold wheel and scroll to zoom", fallback: false, options: ON },
  { key: "loop", section: "Moving around", label: "Loop cursor when panning", fallback: true, options: ON },
  { key: "edgePan", section: "Moving around", label: "Pan at edges when dragging", fallback: true, options: ON },
  { key: "snap", section: "Moving around", label: "Snap to line up", fallback: true, options: ON },
  { key: "minimap", section: "Moving around", label: "Map when zoomed out", fallback: true, options: ON },
  { key: "ghost", section: "Closing tabs", label: "Restore closed pages within", fallback: 1, note: "0 = off", count: { max: 86400, unit: "seconds" } },
  { key: "askClose", section: "Closing tabs", label: "Ask before closing all tabs", fallback: true, options: ON },
  { key: "undoBar", section: "Closing tabs", label: "Undo message", fallback: false, options: ON },
  { key: "updateMode", section: "Updates", label: "Auto update", fallback: "ask", options: [["ask", "Ask"], ["auto", "On"], ["off", "Off"]] },
  { key: "showNews", section: "Updates", label: "Show what's new after updates", fallback: true, options: ON },
  { key: "channel", section: "Updates", label: "Update channel", fallback: "stable", options: [["stable", "Stable"], ["nightly", "Nightly"]] },
  { key: "zoom", section: "Pages", label: "Canvas zoom when browsing", fallback: 85, options: [[70, "70%"], [80, "80%"], [85, "85%"], [90, "90%"], [100, "100%"]] },
  { key: "pageButtons", section: "Pages", label: "Page buttons", fallback: "always", options: [["always", "Always"], ["hover", "On hover"], ["hide", "Hidden"]] },
  { key: "farClick", section: "Pages", label: "Click pages when zoomed out", fallback: true, options: ON },
  { key: "followTabs", section: "Pages", label: "Go to links opened in new tabs", fallback: false, options: ON },
  { key: "pageTabs", section: "Pages", label: "Tabs inside pages", note: "a page can hold several tabs", fallback: true, options: ON },
  { key: "linkTabs", section: "Pages", label: "Links opened in a new tab", when: ({ pageTabs }) => pageTabs, fallback: "page", options: [["page", "Own page"], ["tab", "Tab in the page"]] },
  { key: "dropLinks", section: "Pages", label: "Links dropped on a page's title", when: ({ pageTabs }) => pageTabs, fallback: "tab", options: [["tab", "Tab in the page"], ["page", "Own page"]] },
  { key: "arrows", section: "Pages", label: "Link arrows", fallback: true, options: ON },
  { key: "loadAll", section: "Pages", label: "Load all pages at startup", note: "uses more memory", fallback: false, options: ON },
  { key: "live", section: "Pages", label: "Pages kept running", note: "more uses more memory", fallback: 10, options: [[4, "4"], [10, "10"], [20, "20"]] },
  { key: "tabs", section: "Bars", label: "Tab bar", fallback: "hide", options: [["hide", "Hide"], ["auto", "Auto"], ["show", "Show"]] },
  { key: "toolbar", section: "Bars", label: "Toolbar", fallback: "auto", options: [["auto", "Auto-hide"], ["show", "Always"], ["hide", "Hidden"]] },
  { key: "toolbarPlace", section: "Bars", label: "Toolbar position", fallback: "bottom", options: [["bottom", "Bottom"], ["top", "Top"]] },
  { key: "toolbarLayout", section: "Bars", label: "Toolbar layout", fallback: "pieces", options: [["pieces", "Pieces"], ["one", "One bar"]] },
  { key: "toolbarLabels", section: "Bars", label: "Toolbar labels", fallback: "main", options: [["main", "Main buttons"], ["all", "All"], ["icons", "Icons only"]] },
  { key: "toolbarSize", section: "Bars", label: "Toolbar size", fallback: "medium", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] },
  { key: "toolbarHidden", section: "Bars", label: "Toolbar buttons", fallback: "", parts: CHOICES },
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
