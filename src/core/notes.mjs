export const NOTE = { w: 480, h: 360, minW: 140, minH: 80, head: 32 };
export const TOOLS = [["text", "Type"], ["pen", "Pen"], ["marker", "Highlighter"], ["eraser", "Eraser"], ["line", "Line"], ["arrow", "Arrow"], ["rect", "Rectangle"], ["ellipse", "Ellipse"]];
export const INKS = ["#1d1d1f", "#6b7280", "#ffffff", "#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0a84ff", "#8e4ec6", "#e93d82"];
export const SIZES = [2, 4, 8, 16];
export const PAPERS = { yellow: "#fff3b0", white: "#ffffff", pink: "#ffdbe6", blue: "#d6ebff", green: "#d9f5dd", dark: "#26272b", clear: "transparent" };
export const PATTERNS = ["plain", "lines", "grid", "dots"];
export const FONTS = [16, 24, 36, 56];
export const LIGHT_INK = "#f5f5f7";
export const SHEET = "sheet";
const HISTORY = 100;

export const createNote = (id, props) => ({ id, w: NOTE.w, h: NOTE.h, z: 1, paper: "yellow", pattern: "plain", font: FONTS[0], text: "", color: null, image: null, source: null, strokes: [], ...props });

export const lineStep = note => (note.font ?? FONTS[0]) * 1.5;

export const autoInk = (paper, darkCanvas) => (paper === "dark" || (paper === "clear" && darkCanvas) ? LIGHT_INK : INKS[0]);

export const nextOf = (list, value) => list[(list.indexOf(value) + 1) % list.length];

export const createHistory = () => ({ past: [], future: [] });

export function commit(note, history, strokes) {
  history.past.push(note.strokes);
  history.past.splice(0, history.past.length - HISTORY);
  history.future = [];
  note.strokes = strokes;
}

export function step(note, history, back) {
  const [from, to] = back ? [history.past, history.future] : [history.future, history.past];
  if (!from.length) {
    return false;
  }
  to.push(note.strokes);
  note.strokes = from.pop();
  return true;
}

export const isEmpty = note => !note.text.trim() && !note.strokes.length && !note.image;

export const noteTitle = note => note.text.split("\n").find(line => line.trim())?.trim().slice(0, 80) || (note.image ? "Picture" : note.strokes.length ? "Drawing" : "Empty note");

export function wrap(text, measure, width) {
  return text.split("\n").flatMap(paragraph => {
    const lines = [""];
    for (const word of paragraph.split(/(?<= )/)) {
      if (lines.at(-1) && measure((lines.at(-1) + word).trimEnd()) > width) {
        lines.push("");
      }
      for (const char of word) {
        if (lines.at(-1) && char !== " " && measure(lines.at(-1) + char) > width) {
          lines.push("");
        }
        lines[lines.length - 1] += char;
      }
    }
    return lines;
  });
}
