import { createHistory, parseNotes } from "../core/notes.mjs";

const FILE = "canvasfox-notes.json";
const TYPING_MS = 400;
let store = null;

function createStore() {
  const notes = new Map();
  const histories = new Map();
  const listeners = new Set();
  const path = PathUtils.join(PathUtils.profileDir, FILE);
  let timer = null;
  const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");

  const flush = () => {
    clearTimeout(timer);
    timer = null;
    return IOUtils.writeUTF8(path, JSON.stringify({ notes: [...notes.values()] }), { tmpPath: `${path}.tmp` });
  };

  const load = async () => {
    if (!(await IOUtils.exists(path))) {
      return;
    }
    try {
      for (const note of parseNotes(await IOUtils.readUTF8(path))) {
        notes.set(note.id, note);
      }
    } catch (error) {
      console.error(error);
      await IOUtils.move(path, `${path}.damaged-${Date.now()}`);
    }
  };

  const emit = source => listeners.forEach(listener => listener(source));

  return {
    ready: load().then(() => emit(null)),
    all: () => [...notes.values()],
    get: id => notes.get(id),
    history: id => histories.get(id) ?? histories.set(id, createHistory()).get(id),
    put(note, source, typing = false) {
      notes.set(note.id, note);
      clearTimeout(timer);
      if (typing) {
        timer = setTimeout(flush, TYPING_MS);
      } else {
        flush();
      }
      emit(source);
    },
    remove(id) {
      notes.delete(id);
      histories.delete(id);
      flush();
      emit(null);
    },
    flush: () => (timer === null ? Promise.resolve() : flush()),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const openNotes = () => (store ??= createStore());

export async function saveImage(canvas) {
  const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  const folder = await Downloads.getPreferredDownloadsDirectory();
  await IOUtils.makeDirectory(folder);
  const path = await IOUtils.createUniqueFile(folder, "canvasfox-note.png", 0o644);
  await IOUtils.write(path, new Uint8Array(await blob.arrayBuffer()));
  return path;
}
