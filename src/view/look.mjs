export const system = win => win.matchMedia("(prefers-color-scheme: dark)");

export function dress(host, { theme, backdrop, picture, grid, accent }) {
  host.toggleAttribute("cv-dark", theme === "dark" || (theme === "auto" && system(host.ownerDocument.defaultView).matches));
  host.setAttribute("cv-backdrop", backdrop);
  host.setAttribute("cv-picture", picture);
  host.setAttribute("cv-grid", grid);
  host.style.setProperty("--cv-accent", accent);
}
