const parts = version => String(version).trim().split(".").map(Number);

const REPO = "senecovian/Canvasfox";
const BRANCH = { stable: "main", nightly: "nightly" };

export const channelSource = channel => ({
  version: `https://raw.githubusercontent.com/${REPO}/${BRANCH[channel]}/src/version.txt`,
  notes: `https://raw.githubusercontent.com/${REPO}/${BRANCH[channel]}/CHANGELOG.md`,
  archive: `https://codeload.github.com/${REPO}/zip/refs/heads/${BRANCH[channel]}`,
});

export function wanted(candidate, current, back) {
  const next = parts(candidate);
  return newer(candidate, current) || (!!back && parts(current).length > 3 && next.length < 4 && next.every(Number.isInteger));
}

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
