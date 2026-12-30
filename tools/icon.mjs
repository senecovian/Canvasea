import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { launch, prepare } from "./browser.mjs";

const SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256];

function bitmap(size, rgba) {
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(size, 4);
  header.writeInt32LE(size * 2, 8);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  const bgra = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4;
      bgra.set([rgba[from + 2], rgba[from + 1], rgba[from], rgba[from + 3]], (y * size + x) * 4);
    }
  }
  return Buffer.concat([header, bgra, Buffer.alloc(Math.ceil(size / 32) * 4 * size)]);
}

export function ico(images) {
  const files = images.map(({ size, rgba, png }) => png ?? bitmap(size, rgba));
  const directory = Buffer.alloc(6 + 16 * images.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;
  images.forEach(({ size }, i) => {
    const at = 6 + 16 * i;
    directory.set([size % 256, size % 256], at);
    directory.writeUInt16LE(1, at + 4);
    directory.writeUInt16LE(32, at + 6);
    directory.writeUInt32LE(files[i].length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += files[i].length;
  });
  return Buffer.concat([directory, ...files]);
}

async function draw(svg, sizes) {
  const browser = await launch(prepare(), { prefs: { "canvasfox.updates": false } });
  try {
    return await browser.run(
      async (svg, sizes) => {
        const image = new Image();
        image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
        await image.decode();
        return sizes.map(size => {
          const canvas = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
          canvas.width = canvas.height = size;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0, size, size);
          return size < 256 ? { size, rgba: [...ctx.getImageData(0, 0, size, size).data] } : { size, png: canvas.toDataURL("image/png").split(",")[1] };
        });
      },
      svg,
      sizes
    );
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const images = await draw(readFileSync(new URL("../src/icon.svg", import.meta.url), "utf8"), SIZES);
  writeFileSync(new URL("../installer/canvasfox.ico", import.meta.url), ico(images.map(i => (i.png ? { ...i, png: Buffer.from(i.png, "base64") } : i))));
}
