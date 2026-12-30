import { test } from "node:test";
import assert from "node:assert/strict";
import { ownCopy, rebrand } from "../../src/core/brand.mjs";

test("renames Firefox in brand terms only", () => {
  const out = rebrand("-brand-full-name = Mozilla Firefox\n-brand-product-name = Firefox\n-firefox-home-brand-name = Firefox Home\n-relay-brand-name = Firefox Relay\n-vendor-short-name = Mozilla\ntrademarkInfo = Firefox is a trademark.\n");
  assert.equal(out, "-brand-full-name = Canvasfox\n-brand-product-name = Canvasfox\n-firefox-home-brand-name = Canvasfox Home\n-relay-brand-name = Firefox Relay\n-vendor-short-name = Mozilla\ntrademarkInfo = Firefox is a trademark.\n");
  assert.equal(rebrand("x = { -brand-short-name } is designed by Mozilla"), "x = Canvasfox runs on Firefox, designed by Mozilla");
});

test("renames only Canvasfox's own copy", () => {
  assert.ok(ownCopy("C:\\Users\\a\\AppData\\Local\\Canvasfox\\firefox"));
  assert.ok(ownCopy("/home/a/.local/share/canvasfox/firefox"));
  assert.ok(ownCopy("/Users/a/Library/Application Support/Canvasfox/Firefox.app/Contents/Resources"));
  assert.ok(!ownCopy("C:\\Program Files\\Mozilla Firefox"));
});
