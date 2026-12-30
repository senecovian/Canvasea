const parts = version => String(version).trim().split(".").map(Number);

export function newer(candidate, current) {
  const a = parts(candidate);
  const b = parts(current);
  if (!a.every(Number.isInteger)) {
    return false;
  }
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff) {
      return diff > 0;
    }
  }
  return false;
}
