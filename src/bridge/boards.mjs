import { createBoard, isBlank, latest, parseBoards, serializeBoards } from "../core/boards.mjs";

const { SessionStore } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStore.sys.mjs");
const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");
const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
const KEY = "canvasfox-board";
const SAVE_MS = 400;
const path = PathUtils.join(PathUtils.profileDir, "canvasfox-notes.json");
const backup = `${path}.bak`;
const folder = PathUtils.join(PathUtils.profileDir, "canvasfox-images");
const boards = new Map();
const open = new Set();
let timer = null;
let writing = Promise.resolve();

function write() {
  clearTimeout(timer);
  timer = null;
  const text = serializeBoards([...boards.values()].filter(b => open.has(b.id) || !isBlank(b)));
  writing = writing.then(() => IOUtils.writeUTF8(path, text, { tmpPath: `${path}.tmp`, backupFile: backup })).catch(error => console.error(error));
  return writing;
}

export const flush = () => (timer === null ? writing : write());

export function saveBoards() {
  timer ??= setTimeout(write, SAVE_MS);
}

async function load() {
  for (const file of [path, backup]) {
    if (!(await IOUtils.exists(file))) {
      continue;
    }
    try {
      for (const board of parseBoards(await IOUtils.readUTF8(file))) {
        boards.set(board.id, board);
      }
      return true;
    } catch (error) {
      console.error(error);
      await IOUtils.move(file, `${path}.damaged-${Date.now()}`);
    }
  }
  return false;
}

async function clean() {
  const used = new Set([...boards.values()].flatMap(b => [...b.notes.values()].map(n => n.image)));
  for (const file of await IOUtils.getChildren(folder, { ignoreAbsent: true })) {
    if (!used.has(PathUtils.filename(file))) {
      await IOUtils.remove(file);
    }
  }
}

const ready = load()
  .then(good => good && clean())
  .catch(error => console.error(error));
IOUtils.profileBeforeChange.addBlocker("Canvasfox: save notes", flush);

export const isPrivate = win => PrivateBrowsingUtils.isWindowPrivate(win);

const take = (win, board) => {
  boards.set(board.id, board);
  open.add(board.id);
  board.used = Date.now();
  SessionStore.setCustomWindowValue(win, KEY, board.id);
  return board;
};

export async function openBoard(win) {
  await ready;
  if (isPrivate(win)) {
    return createBoard();
  }
  const own = SessionStore.getCustomWindowValue(win, KEY);
  if (boards.has(own) && !open.has(own)) {
    return take(win, boards.get(own));
  }
  return take(win, (!open.size && latest([...boards.values()])) || createBoard());
}

export function reopenBoard(win, current) {
  const own = SessionStore.getCustomWindowValue(win, KEY);
  if (isPrivate(win) || own === current.id || !boards.has(own) || open.has(own)) {
    return null;
  }
  closeBoard(current);
  return take(win, boards.get(own));
}

export function closeBoard(board) {
  if (open.delete(board.id)) {
    board.used = Date.now();
    if (isBlank(board)) {
      boards.delete(board.id);
    }
    write();
  }
}

const lost = win => (isPrivate(win) ? [] : [...boards.values()].filter(b => !open.has(b.id) && !isBlank(b)));

export const lostItems = win => lost(win).map(({ notes, sheet }) => ({ notes: [...notes.values()], strokes: sheet.strokes }));

export function takeLostItems(win) {
  const found = lostItems(win);
  lost(win).forEach(board => boards.delete(board.id));
  return found;
}

const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
const loaded = new Map();

export const isImage = type => type in TYPES;

export async function storeImage(win, id, blob) {
  if (isPrivate(win)) {
    return URL.createObjectURL(blob);
  }
  const name = `${id}.${TYPES[blob.type]}`;
  await IOUtils.makeDirectory(folder);
  await IOUtils.write(PathUtils.join(folder, name), new Uint8Array(await blob.arrayBuffer()));
  loaded.set(name, Promise.resolve(URL.createObjectURL(blob)));
  return name;
}

export function imageUrl(name) {
  if (name.startsWith("blob:")) {
    return Promise.resolve(name);
  }
  if (!loaded.has(name)) {
    const type = Object.keys(TYPES).find(key => name.endsWith(`.${TYPES[key]}`));
    loaded.set(name, IOUtils.read(PathUtils.join(folder, name)).then(bytes => URL.createObjectURL(new Blob([bytes], { type }))));
  }
  return loaded.get(name);
}
