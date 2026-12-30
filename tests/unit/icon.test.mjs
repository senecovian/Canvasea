import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ico } from "../../tools/icon.mjs";

const entries = file => Array.from({ length: file.readUInt16LE(4) }, (_, i) => ({ size: file[6 + 16 * i] || 256, bytes: file.readUInt32LE(14 + 16 * i), at: file.readUInt32LE(18 + 16 * i) }));

test("ico directory matches its images", () => {
  const file = ico([{ size: 16, rgba: new Uint8Array(1024).fill(9) }, { size: 256, png: Buffer.from("png") }]);
  const last = entries(file).at(-1);
  assert.equal(last.at + last.bytes, file.length);
});

test("shipped icon is drawn in every size with transparent corners", () => {
  const file = readFileSync(new URL("../../installer/canvasfox.ico", import.meta.url));
  const list = entries(file);
  assert.deepEqual(list.map(e => e.size), [16, 20, 24, 32, 40, 48, 64, 128, 256]);
  const { at } = list[3];
  const alpha = (x, y) => file[at + 40 + ((31 - y) * 32 + x) * 4 + 3];
  assert.equal(alpha(0, 0), 0);
  assert.equal(alpha(8, 24), 255);
});
