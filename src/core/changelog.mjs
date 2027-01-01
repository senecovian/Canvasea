import { newer } from "./version.mjs";

const line = text => {
  const [, mark, body] = text.match(/^(###|-) +(.+)/) ?? [];
  return mark ? { head: mark !== "-", text: body.replace(/\*\*|`/g, "").trim() } : null;
};

export const releases = (log, after, upTo) =>
  log
    .replaceAll("\r", "")
    .split(/^## /m)
    .slice(1)
    .map(section => {
      const [title, ...lines] = section.split("\n");
      return { version: title.trim().split(" ")[0], lines: lines.map(line).filter(Boolean) };
    })
    .filter(({ version }) => newer(version, after) && !newer(version, upTo));

export const updateText = ({ current, version, blocked, rejected }) =>
  !version
    ? `Canvasfox ${current} is up to date.`
    : rejected
      ? `Canvasfox ${version} failed its signature check and was not installed.`
      : blocked
        ? `Canvasfox ${version} is out. Run the installer again to get it.`
        : `Canvasfox ${version} is ready. Restart to use it.`;
