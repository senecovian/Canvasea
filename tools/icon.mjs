import { crc32, deflateSync } from "node:zlib";

const WHITE = [255, 255, 255];

export const SHAPES = [
  { x: 40, y: 40, w: 944, h: 944, r: 216, from: [78, 170, 255], to: [92, 52, 226] },
  { x: 168, y: 208, w: 444, h: 348, r: 60, from: WHITE, shadow: true },
  { x: 228, y: 268, w: 40, h: 40, r: 20, from: [92, 92, 236] },
  { x: 668, y: 272, w: 188, h: 248, r: 46, from: WHITE, alpha: 0.7, shadow: true },
  { x: 288, y: 620, w: 488, h: 212, r: 56, from: WHITE, alpha: 0.86, shadow: true },
];

const SHADOW = { dy: 22, blur: 64, alpha: 0.26, color: [16, 8, 74] };

const clamp01 = v => Math.min(1, Math.max(0, v));

function distance(s, x, y) {
  const qx = Math.abs(x - s.x - s.w / 2) - (s.w / 2 - s.r);
  const qy = Math.abs(y - s.y - s.h / 2) - (s.h / 2 - s.r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - s.r;
}

function over(pixel, color, a) {
  for (let i = 0; i < 3; i++) {
    pixel[i] = color[i] * a + pixel[i] * (1 - a);
  }
  pixel[3] = a + pixel[3] * (1 - a);
}

export function raster(width, height = width) {
  const scale = Math.min(width, height) / 1024;
  const ox = (width - 1024 * scale) / 2;
  const oy = (height - 1024 * scale) / 2;
  const data = Buffer.alloc(width * height * 4);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = (px + 0.5 - ox) / scale;
      const y = (py + 0.5 - oy) / scale;
      const pixel = [0, 0, 0, 0];
      for (const s of SHAPES) {
        if (s.shadow) {
          const soft = clamp01(0.5 - distance(s, x, y - SHADOW.dy) / SHADOW.blur);
          over(pixel, SHADOW.color, SHADOW.alpha * soft * soft);
        }
        const coverage = clamp01(0.5 - distance(s, x, y) * scale);
        if (coverage) {
          const t = clamp01((y - s.y) / s.h);
          const color = s.to ? s.from.map((c, i) => c + (s.to[i] - c) * t) : s.from;
          over(pixel, color, coverage * (s.alpha ?? 1));
        }
      }
      const at = (py * width + px) * 4;
      for (let i = 0; i < 3; i++) {
        data[at + i] = pixel[3] ? Math.round(pixel[i] / pixel[3]) : 0;
      }
      data[at + 3] = Math.round(pixel[3] * 255);
    }
  }
  return data;
}

function chunk(type, body) {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length);
  const payload = Buffer.concat([Buffer.from(type), body]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(payload));
  return Buffer.concat([head, payload, sum]);
}

export function png(width, height = width) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8);
  const pixels = raster(width, height);
  const row = width * 4;
  const rows = Buffer.alloc((row + 1) * height);
  for (let y = 0; y < height; y++) {
    pixels.copy(rows, y * (row + 1) + 1, y * row, (y + 1) * row);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk("IHDR", header), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

function bitmap(size) {
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(size, 4);
  header.writeInt32LE(size * 2, 8);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  const pixels = raster(size);
  const bgra = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4;
      bgra.set([pixels[from + 2], pixels[from + 1], pixels[from], pixels[from + 3]], (y * size + x) * 4);
    }
  }
  return Buffer.concat([header, bgra, Buffer.alloc(Math.ceil(size / 32) * 4 * size)]);
}

export function ico(sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]) {
  const images = sizes.map(s => (s >= 256 ? png(s) : bitmap(s)));
  const directory = Buffer.alloc(6 + 16 * sizes.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  sizes.forEach((size, i) => {
    const at = 6 + 16 * i;
    directory.set([size % 256, size % 256], at);
    directory.writeUInt16LE(1, at + 4);
    directory.writeUInt16LE(32, at + 6);
    directory.writeUInt32LE(images[i].length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  });
  return Buffer.concat([directory, ...images]);
}

const hex = color => `#${color.map(c => c.toString(16).padStart(2, "0")).join("")}`;

export function svg() {
  const defs = [];
  const shapes = SHAPES.map((s, i) => {
    let fill = hex(s.from);
    if (s.to) {
      defs.push(`<linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${fill}"/><stop offset="1" stop-color="${hex(s.to)}"/></linearGradient>`);
      fill = `url(#g${i})`;
    }
    const filter = s.shadow ? ' filter="url(#s)"' : "";
    return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="${fill}" opacity="${s.alpha ?? 1}"${filter}/>`;
  });
  defs.push(
    `<filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dy="${SHADOW.dy}" stdDeviation="${SHADOW.blur / 3}" flood-color="${hex(SHADOW.color)}" flood-opacity="${SHADOW.alpha}"/></filter>`
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 1024 1024"><defs>${defs.join("")}</defs>${shapes.join("")}</svg>\n`;
}
