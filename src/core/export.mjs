const escape = text => text.replace(/([\\[\]*_`<>])/g, "\\$1").replace(/\s+/g, " ").trim();
const address = url => url.replace(/[()\s]/g, c => ({ "(": "%28", ")": "%29" })[c] ?? encodeURIComponent(c));
const link = ({ title, url }) => (/^https?:/.test(url) ? `- [${escape(title)}](${address(url)})` : `- ${escape(title)}`);

const page = p => `${link(p)}${p.why ? ` \u2014 ${escape(p.why)}` : ""}`;

export function toMarkdown({ pages, notes, groups }) {
  const sections = [];
  const add = (heading, items) => items.length && sections.push(`${heading ? `## ${heading}\n\n` : ""}${items.join("\n")}`);
  const written = notes.filter(n => n.text.trim());
  const quote = n => `\n${n.text.trim()}\n${n.source ? `\n${link(n.source).slice(2)}\n` : ""}`;
  add("", pages.filter(p => !p.group).map(page));
  for (const group of groups) {
    add(escape(group.label || "Untitled"), [...pages.filter(p => p.group === group.id).map(page), ...written.filter(n => n.group === group.id).map(quote)]);
  }
  add("Notes", written.filter(n => !n.group).map(quote));
  return `${sections.join("\n\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}
