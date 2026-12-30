export const HINTS = [
  "Hold {mod} and scroll to zoom out. Your tabs are pages on a canvas.",
  "Double-click a page's title to fly to it. Drag the title to move it.",
  "{mod}+click a link. It opens beside this page, with an arrow back.",
];

export function advance(step, { browsing, linked }) {
  if ((step === 0 && !browsing) || (step === 1 && browsing) || (step === 2 && linked)) {
    return step + 1;
  }
  return step;
}

export function hintText(step, browsing, mod) {
  if (step >= HINTS.length || browsing === (step === 1)) {
    return null;
  }
  return HINTS[step].replace("{mod}", mod);
}
