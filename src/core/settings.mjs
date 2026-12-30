export const SETTINGS = [
  { key: "tabs", label: "Tab bar", fallback: "hide", options: [["hide", "Hide"], ["auto", "Auto"], ["show", "Show"]] },
  { key: "zoom", label: "Page zoom", fallback: 80, options: [[70, "70%"], [80, "80%"], [90, "90%"], [100, "100%"]] },
  { key: "live", label: "Live pages", fallback: 10, options: [[4, "4"], [10, "10"], [20, "20"]] },
  { key: "wheel", label: "Scroll on empty canvas", fallback: "pan", options: [["pan", "Pan"], ["zoom", "Zoom"]] },
  { key: "toolbar", label: "Toolbar", fallback: "auto", options: [["auto", "Auto-hide"], ["show", "Always"], ["hide", "Hidden"]] },
  { key: "updates", label: "Auto update", fallback: true, options: [[true, "On"], [false, "Off"]] },
  { key: "arrows", label: "Link arrows", fallback: true, options: [[true, "On"], [false, "Off"]] },
];

export const valid = (key, value) => {
  const setting = SETTINGS.find(s => s.key === key);
  return setting.options.some(([option]) => option === value) ? value : setting.fallback;
};
