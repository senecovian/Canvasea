import { INKS, PAPERS, PATTERNS, SIZES, TOOLS } from "./notes.mjs";

export const TOOL_KEYS = { t: "text", p: "pen", h: "marker", e: "eraser", l: "line", a: "arrow", r: "rect", o: "ellipse" };

const FAMILIES = ["pen", "marker", "eraser", "text"];
const family = name => (FAMILIES.includes(name) ? name : "pen");

export const defaultBrush = () => ({
  name: "pen",
  pen: { ink: INKS[0], size: 4 },
  marker: { ink: "#ffc53d", size: 4 },
  eraser: { ink: INKS[0], size: 4 },
  text: { ink: INKS[0], size: 4 },
  paper: "yellow",
  pattern: "plain",
  neat: false,
});

export const inkOf = brush => brush[family(brush.name)].ink;
export const sizeOf = brush => brush[family(brush.name)].size;
export const withTool = (brush, name) => (TOOLS.some(([tool]) => tool === name) ? { ...brush, name } : brush);
export const drawable = brush => (brush.name === "text" ? { ...brush, name: "pen" } : brush);

const set = (brush, key, value) => ({ ...brush, [family(brush.name)]: { ...brush[family(brush.name)], [key]: value } });

export const sized = (brush, size) => set(drawable(brush), "size", size);
export const inked = (brush, ink) => set(brush.name === "eraser" ? { ...brush, name: "pen" } : brush, "ink", ink);

export const nextSize = (brush, step) => SIZES[Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(sizeOf(brush)) + step))];

export function restoreBrush(text) {
  const brush = defaultBrush();
  try {
    const saved = JSON.parse(text);
    for (const key of FAMILIES) {
      brush[key] = {
        ink: INKS.includes(saved[key]?.ink) ? saved[key].ink : brush[key].ink,
        size: SIZES.includes(saved[key]?.size) ? saved[key].size : brush[key].size,
      };
    }
    brush.paper = saved.paper in PAPERS && saved.paper !== "clear" ? saved.paper : brush.paper;
    brush.neat = saved.neat === true;
    brush.pattern = PATTERNS.includes(saved.pattern) ? saved.pattern : brush.pattern;
  } catch {}
  return brush;
}
