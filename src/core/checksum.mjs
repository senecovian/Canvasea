export const checksumFor = (list, name) =>
  list
    .split("\n")
    .map(line => line.trim().split(/\s+/))
    .find(([, file]) => file === name)?.[0]
    .toLowerCase() ?? null;
