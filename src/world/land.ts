import { MeshWriter, blob, lathe, place, quad, rand, rod, terrain } from './mesh-writer';
import { C, bush, pine, range } from './props';

/** The hills around every place: one smooth height function, with terraced fields cut along its contours. */
export type Land = 'gandaki' | 'highland' | 'tichurong';
export type Spot = readonly [x: number, z: number];
export type Hill = readonly [x: number, z: number, rx: number, rz: number, h: number, phase: number];
/** Flat swept ground set into a slope */
export type Pad = readonly [x: number, z: number, rx: number, rz: number, y: number];
/** Terraces on one hill: the direction they face, how far they reach to each side, and their heights */
export type Fields = readonly [hill: number, facing: number, spread: number, low: number, high: number];

export interface LandPlan {
  readonly hills: readonly Hill[];
  readonly pads: readonly Pad[];
  readonly fields: readonly Fields[];
  /** Height of the ground the place itself stands on */
  readonly shoulder: (x: number, z: number) => number;
  readonly path?: readonly Spot[];
  /** Slopes kept free of trees */
  readonly open?: (x: number, z: number) => boolean;
}

export const ease = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, z: number): number => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Smooth value noise, 0–1 */
export const noise = (x: number, z: number): number => {
  const i = Math.floor(x), j = Math.floor(z), u = ease(0, 1, x - i), v = ease(0, 1, z - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
export const mixHex = (a: number, b: number, t: number): number => {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

/** Distance from (x, z) to a line of points */
export const gapTo = (line: readonly Spot[], x: number, z: number): number => {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const ax = line[i][0], az = line[i][1], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

/** The same line with rounded bends, `n` steps between points */
export const bend = (line: readonly Spot[], n: number): Spot[] => {
  const out: Spot[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[Math.max(0, i - 1)], q = line[i], c = line[i + 1], d = line[Math.min(line.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (m: 0 | 1) => 0.5 * (2 * q[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * q[m] + 4 * c[m] - d[m]) * t * t + (3 * q[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(line[line.length - 1]);
  return out;
};

/** A ribbon of water along a line */
export const stream = (w: MeshWriter, line: readonly Spot[], y: number, half: number): void => {
  const side = (i: number): Spot => {
    const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(-(q[1] - p[1]) / l) * half, ((q[0] - p[0]) / l) * half];
  };
  for (let i = 0; i < line.length - 1; i++) {
    const [x0, z0] = line[i], [x1, z1] = line[i + 1], [a0, c0] = side(i), [a1, c1] = side(i + 1);
    quad(w, [x0 + a0, y, z0 + c0], [x0 - a0, y, z0 - c0], [x1 - a1, y, z1 - c1], [x1 + a1, y, z1 + c1], C.water);
  }
};

export const RIVER: readonly Spot[] = [[-15, -8], [-8, -13], [1, -15], [5, -21], [1, -29], [8, -36], [14, -48]];

/** Rounded hills with spurs and hollows. Each hill is a soft dome whose edge wanders. */
const domes = (list: readonly Hill[], x: number, z: number): number => {
  let sum = 0;
  for (const [cx, cz, rx, rz, h, p] of list) {
    const dx = (x - cx) / rx, dz = (z - cz) / rz, a = Math.atan2(dx, dz);
    const r = Math.hypot(dx, dz) * (1 + 0.13 * Math.sin(a * 3 + p) + 0.08 * Math.sin(a * 5 + p * 2.1));
    if (r < 1.9) sum += (h * 1.12 * ((1 + Math.cos((r / 1.9) * Math.PI)) / 2) ** 1.3) ** 2;
  }
  return Math.sqrt(sum);
};

/** 0 in the middle of a pad, 1 at its edge, more outside; the edge wanders a little */
const padAt = (p: Pad, x: number, z: number): number => {
  const dx = (x - p[0]) / p[2], dz = (z - p[1]) / p[3], a = Math.atan2(dx, dz);
  return Math.hypot(dx, dz) * (1 + 0.045 * Math.sin(a * 3 + p[0]) + 0.03 * Math.sin(a * 7 + p[1]));
};

/** Grass, deep grass, dry grass, woodland */
export const GREENS: Record<Land, readonly [number, number, number, number]> = {
  gandaki: [0x76994f, 0x5c8445, 0x97a85c, 0x426f42],
  highland: [0x6f9152, 0x567a46, 0x969a5e, 0x3f6643],
  tichurong: [0xb7a272, 0xa08c62, 0xc7b384, 0x87865a],
};
const CROPS: Record<Land, readonly number[]> = {
  gandaki: [0x9dbb5c, 0x86a852, 0xb9c266, 0xd2bd64, 0x7a9f4e],
  highland: [0x8fae58, 0xa7b063, 0xc2b06c, 0x7f9f52, 0xb79a6a],
  tichurong: [0xcf8f8a, 0xb6786f, 0xc7a27a, 0xd3a59c, 0xb58f64],
};

const STEP = 0.62;
const ARC = 44;

/** Fields along the contours of one hill: a flat strip and a low earth bank for each step. */
const terraceFields = (w: MeshWriter, height: (x: number, z: number) => number, hill: Hill, fields: Fields, land: Land): void => {
  const [cx, cz, rx, rz] = hill;
  const [, facing, spread, low, high] = fields;
  const levels = Math.floor((high - low) / STEP);
  const reach = Math.max(rx, rz) * 1.7, scan = 90;
  // How far from the top each contour lies, per direction
  const far = new Float32Array((levels + 1) * (ARC + 1));
  for (let i = 0; i <= ARC; i++) {
    const a = facing + (i / ARC - 0.5) * 2 * spread, s = Math.sin(a), c = Math.cos(a);
    let k = levels, before = Infinity;
    for (let n = 0; n <= scan && k >= 0; n++) {
      const y = Math.min(before, height(cx + (s * reach * n) / scan, cz + (c * reach * n) / scan));
      while (k >= 0 && y < low + k * STEP) far[k-- * (ARC + 1) + i] = (reach * n) / scan;
      before = y;
    }
    for (; k >= 0; k--) far[k * (ARC + 1) + i] = reach;
  }
  // Fields follow the hill in long curves, not every bump
  const smooth = new Float32Array(far.length);
  for (let k = 0; k <= levels; k++) for (let i = 0; i <= ARC; i++) {
    let sum = 0, n = 0;
    for (let d = -3; d <= 3; d++) if (i + d >= 0 && i + d <= ARC) { sum += far[k * (ARC + 1) + i + d]; n++; }
    smooth[k * (ARC + 1) + i] = sum / n;
  }
  const at = (k: number, i: number, y: number): [number, number, number] => {
    const a = facing + (i / ARC - 0.5) * 2 * spread, r = smooth[k * (ARC + 1) + i];
    return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  };
  const crops = CROPS[land], bank = land === 'tichurong' ? 0xa08660 : 0x8a8a4c, grain = w.grain;
  for (let k = 1; k <= levels; k++) {
    // Each step starts and ends in its own place, so the fields fray into the slope
    const from = Math.floor(hash(k, cx) * 3), to = ARC - Math.floor(hash(k, cz) * 3);
    const base = low + (k - 1) * STEP;
    // The ends sink into the hillside
    const sink = (i: number) => 0.9 * (1 - Math.min(ease(from, from + 9, i), ease(to, to - 9, i)));
    let crop = 0, left = 0;
    for (let i = from; i < to; i++) {
      if (left-- <= 0) {
        crop = crops[Math.floor(rand(w) * crops.length)];
        left = 4 + Math.floor(rand(w) * 9);
      }
      const tint = mixHex(crop, 0x7f9a9c, ease(-20, -58, cz) * 0.5);
      w.grain = 0.012;
      const y0 = base + STEP - sink(i), y1 = base + STEP - sink(i + 1);
      quad(w, at(k - 1, i, y0), at(k - 1, i + 1, y1), at(k, i + 1, y1 + 0.05), at(k, i, y0 + 0.05), tint);
      w.grain = 0.05;
      quad(w, at(k - 1, i, base - 0.35), at(k - 1, i + 1, base - 0.35), at(k - 1, i + 1, y1), at(k - 1, i, y0), bank);
    }
  }
  w.grain = grain;
};

const roundTree = (w: MeshWriter, i: number, far: boolean): void => {
  const tone = [C.leaf, C.leafDark, 0x5f9350];
  rod(w, [0, 0, 0], [0, 0.6, 0], 0.09, 0.07, 0x6f4c33, 4);
  blob(w, 0, 1.05, 0, 0.72, 0.66, 0.72, tone[i % 3], far ? 6 : 8, far ? 4 : 5);
  if (!far) blob(w, 0.4, 0.82, 0.15, 0.45, 0.4, 0.45, tone[(i + 1) % 3], 7, 4);
};

/** Draws the land and returns the height of the ground anywhere on it. */
export function drawLand(w: MeshWriter, water: MeshWriter, land: Land, plan: LandPlan): (x: number, z: number) => number {
  const { hills, pads, fields, shoulder, path = [], open } = plan;
  const [grass, deep, dry, wood] = GREENS[land];
  const earth = land === 'tichurong' ? 0xc4a37c : land === 'highland' ? 0xbd976b : 0xcaa072;
  const river = bend(RIVER, 5);

  const height = (x: number, z: number): number => {
    const far = domes(hills, x, z);
    let y = Math.max(shoulder(x, z), -5.3 + far) + Math.min(1, far * 0.4 + 0.12) * ((noise(x * 0.22, z * 0.22) - 0.5) * 1.1 + (noise(x * 0.6 + 9, z * 0.6) - 0.5) * 0.3);
    // The river keeps a valley open
    if (z < -6) y += (-5.7 - y) * (1 - ease(1.2, 11, gapTo(RIVER, x, z))) * ease(-6, -9, z);
    for (const p of pads) y += (p[4] - y) * (1 - ease(0.97, 1.62, padAt(p, x, z)));
    return y;
  };
  /** 1 where fields are, so the slope under them drops and trees keep out */
  const farmed = (x: number, z: number, y: number): number => {
    let most = 0;
    for (const [n, facing, spread, low, high] of fields) {
      const dx = x - hills[n][0], dz = z - hills[n][1];
      const off = Math.abs(((Math.atan2(dx, dz) - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (off < spread && y > low - 0.4 && y < high + 0.4 && Math.hypot(dx / hills[n][2], dz / hills[n][3]) < 1.7) most = Math.max(most, 1 - ease(spread * 0.8, spread, off));
    }
    return most;
  };
  const sheet = (x: number, z: number): number => {
    const y = height(x, z);
    return y - farmed(x, z, y) * 0.32;
  };
  const tint = (x: number, z: number, _y: number, up: number): number => {
    const u = x * 0.8 + z * 0.6, v = z * 0.8 - x * 0.6;
    const n = noise(u * 0.15 + 4, v * 0.15) * 0.55 + noise(x * 0.33, z * 0.33 + 20) * 0.3 + noise(u * 0.9, v * 0.9) * 0.15;
    const m = noise(x * 0.5, z * 0.5 + 7) * 0.5 + noise(u * 1.1, v * 1.1 + 3) * 0.5;
    let c = mixHex(grass, dry, ease(0.5, 0.75, n));
    c = mixHex(c, deep, ease(0.48, 0.75, 1 - n) * 0.85);
    c = mixHex(c, wood, ease(0.6, 0.85, m) * 0.4);
    c = mixHex(c, land === 'tichurong' ? 0xa88a68 : 0x9d9155, ease(0.75, 0.5, up) * 0.3);
    c = mixHex(c, 0x7f9a9c, ease(-20, -58, z) * 0.55);
    let bare = 0;
    for (const p of pads) bare = Math.max(bare, 1 - ease(0.95, 1.1, padAt(p, x, z) + (m - 0.5) * 0.08));
    if (path.length) bare = Math.max(bare, 1 - ease(0.2, 0.6, gapTo(path, x, z) + (m - 0.5) * 0.15));
    return mixHex(c, earth, bare);
  };

  // Fine land close by, coarser rings further out; nothing where the camera can never look
  const unseen = (x: number, z: number) => Math.abs(x) > 13 + (13 - z) * 1.5;
  terrain(w, -16, 16, -11, 10, 84, 54, sheet, tint, unseen);
  terrain(w, -58, 58, -38, 18, 72, 36, (x, z) => sheet(x, z) - (Math.abs(x) < 16.1 && z > -11.1 && z < 10.1 ? 0.35 : 0), tint,
    (x, z) => unseen(x, z) || (Math.abs(x) < 14.4 && z > -9.4 && z < 8.4));
  terrain(w, -84, 84, -66, -36, 44, 9, (x, z) => sheet(x, z) - 0.2, tint);
  for (const f of fields) terraceFields(w, height, hills[f[0]], f, land);

  if (land === 'gandaki') range(w, -62, -75, 75, -5, 19, 0.5, 0x8f9ab8, 0x7d8aa6, 0.9);
  else if (land === 'highland') range(w, -52, -70, 70, -5, 23, 0.46, 0x8a94ad, 0x6f8580, 2.1);
  else range(w, -62, -80, 80, -5, 23, 0.5, 0xa9a0a4, 0xa08468, 1.6);
  stream(water, river, -5.14, 1.5);

  // Woods gather in the hollows and above the fields
  const clear = (x: number, z: number, gap: number) =>
    pads.every((p) => padAt(p, x, z) > gap) && gapTo(RIVER, x, z) > 2.6 && (path.length === 0 || gapTo(path, x, z) > 0.9);
  const count = land === 'gandaki' ? 430 : land === 'highland' ? 520 : 120;
  for (let i = 0; i < count; i++) {
    const x = (rand(w) - 0.5) * 84, z = -6 - rand(w) * 42, size = 0.75 + rand(w) * 0.7, turn = rand(w) * 6, pick = rand(w);
    if (noise(x * 0.17 + 30, z * 0.17) < 0.46 || unseen(x, z) || !clear(x, z, 1.7) || open?.(x, z)) continue;
    const y = height(x, z);
    if (farmed(x, z, y) > 0.1) continue;
    place(w, x, y - 0.08, z, { ry: turn, s: size }, () => {
      if (land === 'tichurong') bush(w, 0.6, 0x7c8a58);
      else if (pick > (land === 'highland' ? 0.25 : 0.72)) pine(w, 2.6);
      else roundTree(w, i, z < -17);
    });
  }
  // Grass, shrubs and flowers on the slope in front
  for (let i = 0; i < 420; i++) {
    const x = (rand(w) - 0.5) * 26, z = -9 + rand(w) * 17, t = rand(w);
    if (!clear(x, z, 1.13)) continue;
    const y = height(x, z);
    if (t > 0.965) place(w, x, y - 0.05, z, { s: 0.5 }, () => bush(w, 0.6, i % 2 ? C.leaf : C.leafDark));
    else if (t > 0.84) blob(w, x, y + 0.06, z, 0.05, 0.05, 0.05, [C.marigold, 0xfbf3df, 0xd9576b][i % 3], 5, 3);
    else for (let k = 0; k < 3; k++) lathe(w, x + (k - 1) * 0.06, y - 0.02, z + (k % 2) * 0.05, [[0.028, 0], [0, 0.2 + (k % 2) * 0.07]], k % 2 ? deep : wood, 3);
  }
  return height;
}
