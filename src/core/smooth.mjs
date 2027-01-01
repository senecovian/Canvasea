const HOLD = 30;
const LIMIT = 400;

export const far = ([x1, y1], [x2, y2]) => Math.hypot(x2 - x1, y2 - y1);
export const heading = ([x1, y1], [x2, y2]) => Math.atan2(y2 - y1, x2 - x1);
const bend = (a, b, c) => Math.abs(Math.atan2(Math.sin(heading(b, c) - heading(a, b)), Math.cos(heading(b, c) - heading(a, b))));
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

export const lengthOf = points => points.slice(1).reduce((sum, p, i) => sum + far(points[i], p), 0);

export function resample(points, count) {
  const step = lengthOf(points) / (count - 1);
  const out = [points[0]];
  let left = step;
  let from = points[0];
  for (let i = 1; i < points.length && out.length < count - 1; ) {
    const gap = far(from, points[i]);
    if (gap < left || !gap) {
      left -= gap;
      from = points[i++];
    } else {
      from = from.map((v, n) => v + ((points[i][n] - v) * left) / gap);
      out.push(from);
      left = step;
    }
  }
  return [...out, points.at(-1)];
}

export function off([x, y], [x1, y1], [x2, y2]) {
  const size = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const t = size ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / size)) : 0;
  return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1));
}

export function thin(points, slack) {
  const keep = new Set([0, points.length - 1]);
  const spans = [[0, points.length - 1]];
  while (spans.length) {
    const [a, b] = spans.pop();
    let worst = slack;
    let at = 0;
    for (let i = a + 1; i < b; i++) {
      const gap = off(points[i], points[a], points[b]);
      if (gap > worst) {
        [worst, at] = [gap, i];
      }
    }
    if (at) {
      keep.add(at);
      spans.push([a, at], [at, b]);
    }
  }
  return [...keep].sort((a, b) => a - b);
}

function relax(points, strength, corners) {
  const n = points.length;
  const main = points.map((_, i) => (i === 0 || i === n - 1 || corners.has(i) ? HOLD : 1));
  const pull = [...main];
  const one = new Array(n).fill(0);
  const two = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (corners.has(i)) {
      continue;
    }
    main[i - 1] += strength;
    main[i] += 4 * strength;
    main[i + 1] += strength;
    one[i - 1] -= 2 * strength;
    one[i] -= 2 * strength;
    two[i - 1] += strength;
  }
  const out = points.map((p, i) => p.map(v => v * pull[i]));
  for (let i = 0; i < n; i++) {
    for (const [step, value] of [[1, one[i]], [2, two[i]]]) {
      if (i + step < n && value) {
        const share = value / main[i];
        main[i + step] -= share * value;
        if (step === 1 && i + 2 < n) {
          one[i + 1] -= share * two[i];
        }
        out[i + step] = out[i + step].map((v, k) => v - share * out[i][k]);
      }
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    out[i] = out[i].map((v, k) => (v - (i + 1 < n ? one[i] * out[i + 1][k] : 0) - (i + 2 < n ? two[i] * out[i + 2][k] : 0)) / main[i]);
  }
  return out;
}

const strengthOf = (wave, step) => (wave / (2 * Math.PI * step)) ** 4;

export function smooth(points, scale) {
  const length = lengthOf(points);
  const count = clamp(Math.round(length / (3 * scale)), 6, LIMIT);
  const step = length / (count - 1);
  const even = resample(points, count);
  const rough = thin(even, 3 * scale);
  const corners = new Set(rough.filter((at, i) => i && i < rough.length - 1 && bend(even[rough[i - 1]], even[at], even[rough[i + 1]]) > 1.2));
  const calm = relax(even, strengthOf(16 * scale, step), corners);
  const turned = calm.slice(2).reduce((sum, p, i) => sum + bend(calm[i], calm[i + 1], p), 0);
  const wave = clamp((0.35 * length) / (turned / (2 * Math.PI) + 0.5), 12 * scale, 90 * scale);
  return relax(even, strengthOf(wave, step), corners).flatMap((p, i) => (corners.has(i) ? [p, p] : [p]));
}
