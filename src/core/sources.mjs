export const LINK_MS = 30000;
export const TEXT_MS = 600000;
const KEEP = 10;
const LABEL = 80;

const flat = text => (text ?? "").replace(/\s+/g, " ").trim();

export function createSources() {
  const links = new Map();
  let texts = [];
  let dragged = null;
  const sources = {
    drag(id, { href, text }, now) {
      dragged = { id, href, text, at: now };
    },
    dropped(href, now) {
      const hit = dragged;
      dragged = null;
      if (hit?.href !== href || now - hit.at >= TEXT_MS) {
        return null;
      }
      sources.link(hit.id, hit.text, now);
      return hit.id;
    },
    link(id, text, now) {
      const label = flat(text).slice(0, LABEL);
      if (label) {
        links.set(id, { label, at: now });
      } else {
        links.delete(id);
      }
    },
    take(id, now) {
      const entry = links.get(id);
      links.delete(id);
      return entry && now - entry.at < LINK_MS ? entry.label : null;
    },
    text({ text, url, title }, now) {
      if (flat(text) && /^(https?|file|data):/.test(url)) {
        texts = [{ text: flat(text), url, title, at: now }, ...texts].slice(0, KEEP);
      }
    },
    find(words, now) {
      const hit = texts.find(t => t.text === flat(words) && now - t.at < TEXT_MS);
      return hit ? { url: hit.url, title: hit.title || hit.url } : null;
    },
  };
  return sources;
}
