export const HINTS = [
  { text: "Hold {mod} and scroll to zoom out. Your tabs are pages on a canvas.", away: false },
  { text: "Double-click a page's title to fly to it. Drag the title to move it.", away: true },
  { text: "{mod}+click a link. You go to it, with an arrow back to this page.", away: false },
  { text: "Right-click the canvas for notes, drawing and more. Press ? for every shortcut.", away: true },
];

export function advance(step, { browsing, linked }) {
  if ((step === 0 && !browsing) || (step === 1 && browsing) || (step === 2 && linked)) {
    return step + 1;
  }
  return step;
}

export function hintText(step, browsing, mod) {
  const hint = HINTS[step];
  return hint && hint.away !== browsing ? hint.text.replace("{mod}", mod) : null;
}
