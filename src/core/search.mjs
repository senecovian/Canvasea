const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

function score(word, text) {
  const at = text.indexOf(word);
  if (at < 0) {
    return 0;
  }
  return at === 0 ? 4 : /[\s/.:_-]/.test(text[at - 1]) ? 3 : 1;
}

export function search(query, entries, limit = 12) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) {
    return entries.slice(0, limit);
  }
  return entries
    .map((entry, order) => {
      const title = fold(entry.title);
      const more = fold(entry.more ?? "");
      const scores = words.map(word => Math.max(score(word, title) * 2, score(word, more)));
      return { entry, order, total: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 0) };
    })
    .filter(hit => hit.total)
    .sort((a, b) => b.total - a.total || a.order - b.order)
    .slice(0, limit)
    .map(hit => hit.entry);
}
