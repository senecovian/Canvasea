import { test } from "node:test";
import assert from "node:assert/strict";
import { ico, raster } from "../../tools/icon.mjs";

test("icon has transparent corners and opaque body", () => {
  const pixels = raster(64);
  assert.equal(pixels[3], 0);
  assert.equal(pixels[(32 * 64 + 32) * 4 + 3], 255);
});

test("ico directory matches its images", () => {
  const file = ico([16, 32, 256]);
  assert.equal(file.readUInt16LE(4), 3);
  const last = 6 + 16 * 2;
  assert.equal(file.readUInt32LE(last + 12) + file.readUInt32LE(last + 8), file.length);
});
