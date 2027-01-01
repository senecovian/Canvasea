import { h, setText } from "./dom.mjs";

const REPO = "https://github.com/senecovian/Canvasfox";

const LINKS = [
  ["Project on GitHub", REPO],
  ["Report a problem", `${REPO}/issues`],
  ["License", `${REPO}/blob/main/LICENSE`],
];

export function createAbout(doc) {
  const version = h(doc, "p", { class: "cv-about-version" });
  const line = (text, cls = "") => h(doc, "p", { class: cls }, text);
  const el = h(
    doc,
    "div",
    { class: "cv-panel cv-about", role: "dialog", "aria-label": "About Canvasfox", hidden: "" },
    h(doc, "img", { src: "chrome://canvasfox/content/icon.svg", alt: "" }),
    h(doc, "h2", {}, "Canvasfox"),
    version,
    line("Your Firefox tabs on an infinite canvas, with notes and drawings beside them."),
    line("Made by senecovian, who directs the project. AI agents write all the code."),
    h(doc, "div", { class: "cv-about-links" }, ...LINKS.map(([label, url]) => h(doc, "button", { class: "cv-wide", "data-url": url }, label))),
    line("\u00a9 2026\u20132027 senecovian. Open source under the Mozilla Public License 2.0.", "cv-about-legal"),
    line("An independent project, not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.", "cv-about-legal")
  );

  return {
    el,
    fill: value => setText(version, `Version ${value}`),
  };
}
