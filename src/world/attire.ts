import { MeshWriter, blob, cloth, lathe, place, rod } from './mesh-writer';
import { C, PersonLook, armOf, person, ring } from './props';

/**
 * Magar dress as separate garments, each cut to lie on the same body, so any of them can be put on or taken off.
 * Forms and colours follow the descriptions in data/avatarData.ts and data/heritageData.ts.
 */
type P3 = [number, number, number];
const TAU = Math.PI * 2;
/** Centre of the head */
const HY = 1.375;

const WOMAN_HANDS: PersonLook['hands'] = [[-0.265, 0.72, 0.12], [0.265, 0.72, 0.12]];
const MAN_HANDS: PersonLook['hands'] = [[-0.27, 0.72, 0.1], [0.27, 0.72, 0.1]];
export const HER_SKIN = 0xc68d62;
export const HIS_SKIN = 0xb67c52;

const between = (line: readonly (readonly [number, number])[], y: number): number => {
  let i = 0;
  while (i < line.length - 2 && line[i + 1][0] < y) i++;
  const [y0, r0] = line[i], [y1, r1] = line[i + 1], t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  return r0 + (r1 - r0) * t;
};
/** Half-width of the body at a height; front to back is 0.86 of it */
const bodyR = (y: number): number => between([[0.7, 0.172], [0.75, 0.186], [0.91, 0.184], [1.01, 0.187], [1.11, 0.161], [1.17, 0.087], [1.22, 0.064]], y);
const skirtR = (y: number): number => between([[0.02, 0.318], [0.12, 0.31], [0.32, 0.268], [0.56, 0.22], [0.76, 0.186]], y);
const DEEP = 0.88;

/** Pushes a point out of the body and the shoulders, so cloth lies on them */
const drape = (p: P3, off: number): P3 => {
  const need = bodyR(p[1]) + off, have = Math.hypot(p[0], p[2] / DEEP);
  if (have < need && have > 0.001) { p[0] *= need / have; p[2] *= need / have; }
  for (const s of [-1, 1]) {
    const dx = p[0] - s * 0.155, dy = p[1] - 1.075, d = Math.hypot(dx, dy, p[2]), r = 0.064 + off;
    if (d < r && d > 0.001) { p[0] = s * 0.155 + (dx / d) * r; p[1] = 1.075 + (dy / d) * r; p[2] *= r / d; }
  }
  return p;
};

/** A broad band of cloth from one shoulder to the other hip and round the back. `side` is the shoulder: 1 is her left. */
const sash = (w: MeshWriter, side: 1 | -1, width: number, off: number, paint: (u: number, v: number) => number, nu = 60, nv = 10, fold = 0.0055): void => {
  const way: P3[] = [
    [0.112, 1.15, 0], [0.078, 1.07, 0.14], [-0.015, 0.955, 0.17], [-0.125, 0.84, 0.13],
    [-0.2, 0.79, 0], [-0.13, 0.85, -0.13], [-0.005, 0.975, -0.17], [0.082, 1.085, -0.12],
  ];
  const n = way.length;
  const spot = (u: number): P3 => {
    const k = (((u % 1) + 1) % 1) * n, i = Math.floor(k), t = k - i;
    const a = way[(i + n - 1) % n], b = way[i % n], c = way[(i + 1) % n], d = way[(i + 2) % n];
    const f = (m: number) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
    return [f(0), f(1), f(2)];
  };
  const at = (u: number, v: number): P3 => {
    const c = spot(u), a = spot(u - 0.01), b = spot(u + 0.01);
    const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    // Outwards from the spine, and upwards over the shoulder
    const lift = Math.max(0, (c[1] - 1.08) / 0.07) * 0.12;
    const ol = Math.hypot(c[0], lift, c[2]) || 1, ox = c[0] / ol, oy = lift / ol, oz = c[2] / ol;
    let wx = ty * oz - tz * oy, wy = tz * ox - tx * oz, wz = tx * oy - ty * ox;
    const wl = Math.hypot(wx, wy, wz) || 1;
    wx /= wl; wy /= wl; wz /= wl;
    // Gathered on the shoulder, wide on the chest; long folds run along it
    const k = (v - 0.5) * width * (0.72 + 0.28 * Math.min(1, Math.abs(c[1] - 1.15) / 0.16)) * (1 - 0.45 * Math.min(1, Math.max(0, (0.87 - c[1]) / 0.08)));
    const rise = Math.sin(v * 15 + Math.sin(u * TAU * 2) * 0.9) * fold;
    const p = drape([c[0] + wx * k, c[1] + wy * k, c[2] + wz * k], off + 0.006);
    p[0] += ox * rise; p[1] += oy * rise; p[2] += oz * rise;
    p[0] *= side;
    return p;
  };
  if (side === -1) cloth(w, nu, nv, at, paint);
  else cloth(w, nu, nv, (u, v) => at(1 - u, v), (u, v) => paint(1 - u, v));
};

/* ---- Her ---- */

export function plainWoman(w: MeshWriter): void {
  person(w, { wears: 'gunyu', main: 0xe7dcc8, lower: 0, wrap: null, waist: 0x3a2230, hair: C.hair, skin: HER_SKIN, hands: WOMAN_HANDS, plain: true });
  // Pleated skirt with a woven hem
  w.grain = 0.015;
  cloth(w, 84, 30, (u, v) => {
    const a = u * TAU - Math.PI, y = 0.025 + v * 0.735;
    const r = skirtR(y) + Math.sin(a * 17 + Math.sin(v * 3 + a) * 0.5) * (0.013 * (1 - v) + 0.002);
    return [Math.sin(a) * r, y, Math.cos(a) * r * (0.96 - 0.08 * v)];
  }, (u, v) => {
    const col = Math.floor(u * 84), row = Math.floor(v * 30);
    if (row === 0 || row === 5) return 0xa81c2c;
    if (row === 1 || row === 4) return C.gold;
    if (row < 4) return (col + row) % 4 < 2 ? 0x2a1a24 : C.gold;
    return row % 6 === 0 || col % 7 === 0 ? 0x57384a : 0x33202e;
  });
}

const cholo = (w: MeshWriter): void => {
  const crimson = 0xa81a2c, deep = 0x8d1424;
  cloth(w, 48, 14, (u, v) => {
    const a = u * TAU - Math.PI, y = 0.76 + v * 0.445, r = bodyR(y) + 0.009 + Math.max(0, v - 0.85) * 0.08 + Math.sin(a * 9 + v * 4) * 0.0022 * (1 - v);
    return [Math.sin(a) * r, y, Math.cos(a) * r * DEEP];
  }, (u, v) => {
    return v > 0.93 || v < 0.07 ? C.gold : Math.floor(u * 48) % 6 === 0 ? deep : crimson;
  });
  // The front closes on the slant
  cloth(w, 2, 16, (u, v) => {
    const a = 0.53 - v * 0.75 + (u - 0.5) * 0.085, y = 0.77 + v * 0.4, r = bodyR(y) + 0.0135;
    return [Math.sin(a) * r, y, Math.cos(a) * r * DEEP];
  }, () => C.gold);
  for (let k = 0; k < 2; k++) {
    const [shoulder, elbow, hand] = armOf(WOMAN_HANDS, k);
    const to = (t: number): P3 => [elbow[0] + (hand[0] - elbow[0]) * t, elbow[1] + (hand[1] - elbow[1]) * t, elbow[2] + (hand[2] - elbow[2]) * t];
    blob(w, shoulder[0], shoulder[1], shoulder[2], 0.071, 0.071, 0.071, crimson, 14, 9);
    rod(w, shoulder, elbow, 0.067, 0.058, crimson, 14);
    blob(w, elbow[0], elbow[1], elbow[2], 0.058, 0.058, 0.058, crimson, 12, 8);
    rod(w, elbow, to(0.72), 0.056, 0.047, crimson, 14);
    rod(w, to(0.66), to(0.72), 0.051, 0.05, C.gold, 14);
    rod(w, to(0.72), to(0.88), 0.05, 0.049, 0x1f6b45, 14);
  }
  // Four ties
  for (const [x, y] of [[-0.03, 1.09], [0.03, 1.0], [0.065, 0.92], [0.095, 0.85]]) {
    const z = Math.sqrt(Math.max(0, 1 - (x / 0.19) ** 2)) * bodyR(y) * DEEP + 0.009;
    blob(w, x, y, z, 0.01, 0.01, 0.007, C.gold, 8, 5);
    for (const s of [-1, 1]) rod(w, [x, y, z], [x + s * 0.014, y - 0.045, z + 0.004], 0.0045, 0.003, C.gold, 5);
  }
};

const ghalek = (w: MeshWriter): void => {
  const crimson = 0xb01c30, green = 0x17613f;
  const weave = (along: number, v: number, rows: number): number => {
    if (v < 0.1 || v > 0.9) return C.gold;
    if (v < 0.3) return Math.floor(along * 2) % 5 === 0 ? 0x2a8558 : green;
    // Small woven flowers
    const x = Math.abs((Math.floor(along) % 6) - 3), y = Math.abs((Math.floor(v * rows) % 6) - 3);
    return x + y === 0 ? 0xf7e3a6 : x + y === 1 ? 0xe9b949 : crimson;
  };
  sash(w, 1, 0.21, 0.014, (u, v) => weave(u * 60, v, 12), 60, 12);
  // The end falls across the skirt from her right hip
  cloth(w, 46, 18, (u, v) => {
    const a = -1.95 + u * 3.15, low = 0.13 + 0.55 * u ** 1.25, y = low + (0.785 - low) * v;
    const r = skirtR(y) + 0.02 + Math.sin(a * 6 + v * 5) * 0.007 * (1 - v * 0.7);
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.94];
  }, (u, v) => weave(u * 46, v * 0.86, 21), true);
};

const patuka = (w: MeshWriter): void => {
  const sun = 0xf0be2e, fold = 0xd99f1c;
  cloth(w, 52, 12, (u, v) => {
    const a = u * TAU - Math.PI, r = 0.217 + Math.sin(v * Math.PI) * 0.011 + Math.sin(v * 17 + Math.sin(a * 2) * 1.4) * 0.0045;
    return [Math.sin(a) * r, 0.705 + v * 0.135 + Math.sin(a) * 0.012, Math.cos(a) * r * 0.95];
  }, (_, v) => (Math.floor(v * 12) % 4 === 0 ? fold : sun));
  const x = 0.12, z = 0.19;
  blob(w, x, 0.775, z, 0.038, 0.032, 0.026, sun, 12, 8);
  for (const s of [-1, 1]) cloth(w, 5, 14, (u, v) => {
    const down = 1 - v;
    return [x + s * 0.02 + s * down * 0.045 + (u - 0.5) * (0.035 + down * 0.05), 0.77 - down * (0.27 + s * 0.035), z + down * 0.07 + Math.sin(u * 7 + down * 5) * 0.007];
  }, (_, v) => (v < 0.08 ? 0xa81c2c : v < 0.16 ? C.gold : sun), true);
};

const kantha = (w: MeshWriter): void => {
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1, y = 0.94 + 0.215 * (t * t * 0.55 + t ** 4 * 0.45), x = t * 0.105 * (1.12 - 0.12 * t * t);
    const z = Math.sqrt(Math.max(0.02, 1 - (x / Math.max(0.09, bodyR(y))) ** 2)) * bodyR(y) * DEEP + 0.038;
    const [bx, by, bz] = drape([x, y, z], 0.024);
    if (i % 3 === 0) blob(w, bx, by, bz, 0.021, 0.021, 0.02, 0xe6b02c, 10, 7);
    else blob(w, bx, by, bz, 0.0135, 0.0135, 0.0135, i % 6 < 3 ? 0xb5182c : 0x1b7a4e, 8, 5);
  }
  for (let i = 1; i < 9; i++) {
    const a = Math.PI / 2 + (i / 9) * Math.PI;
    blob(w, Math.sin(a) * 0.1, 1.158 + Math.sin((i / 9) * Math.PI) * 0.02, Math.cos(a) * 0.1, 0.013, 0.013, 0.013, 0xb5182c, 6, 4);
  }
  // Pendant
  blob(w, 0, 0.912, bodyR(0.91) * DEEP + 0.045, 0.027, 0.033, 0.012, 0xe6b02c, 14, 9);
  blob(w, 0, 0.912, bodyR(0.91) * DEEP + 0.056, 0.011, 0.013, 0.006, 0xb5182c, 9, 6);
};

const mundri = (w: MeshWriter): void => {
  for (const s of [-1, 1]) {
    // A row of small rings up the edge of the ear, and one large ring below
    for (const [x, y, r] of [[0.199, 0.018, 0.012], [0.203, -0.006, 0.013], [0.202, -0.031, 0.014]])
      place(w, s * x, HY + y, 0.004, { rx: Math.PI / 2 }, () => ring(w, 0, 0, 0, r, 0.0042, 0xe6b02c));
    place(w, s * 0.196, HY - 0.092, 0.008, { rx: Math.PI / 2 }, () => ring(w, 0, 0, 0, 0.038, 0.0085, 0xe6b02c));
    blob(w, s * 0.196, HY - 0.131, 0.012, 0.012, 0.012, 0.012, 0xf4cf62, 9, 6);
  }
};

const dhugri = (w: MeshWriter): void => {
  const x = 0.021, y = HY - 0.05, z = 0.189;
  for (let i = 0; i < 6; i++) blob(w, x + Math.sin((i / 6) * TAU) * 0.0075, y + Math.cos((i / 6) * TAU) * 0.0075, z, 0.0052, 0.0052, 0.004, 0xf0bf3a, 8, 5);
  blob(w, x, y, z + 0.003, 0.0045, 0.0045, 0.004, 0xb5182c, 8, 5);
};

const sirbandi = (w: MeshWriter): void => {
  const gold = 0xe9b532, pale = 0xf6d469;
  // Two chains along the hair and one over the parting
  for (const [rise, r] of [[0.118, 0.0105], [0.137, 0.0085]])
    for (let i = -10; i <= 10; i++) {
      const a = i * 0.137;
      blob(w, Math.sin(a) * 0.196, HY + rise - Math.abs(i) ** 1.5 * 0.0034, Math.cos(a) * 0.158 - 0.002, r, r, r, i % 2 ? pale : gold, 6, 5);
    }
  for (let i = 0; i < 11; i++) {
    const a = 0.25 + i * 0.125;
    blob(w, 0, HY + 0.045 + Math.sin(a + 0.32) * 0.188, -0.042 + Math.cos(a + 0.32) * 0.18, 0.0095, 0.0095, 0.0095, i % 2 ? pale : gold, 6, 5);
  }
  // Small drops on the forehead
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue;
    const a = i * 0.137;
    blob(w, Math.sin(a) * 0.19, HY + 0.1 - Math.abs(i) ** 1.5 * 0.0042, Math.cos(a) * 0.163, 0.0065, 0.011, 0.005, gold, 6, 4);
  }
  // Flower medallion
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    blob(w, Math.sin(a) * 0.02, HY + 0.107 + Math.cos(a) * 0.02, 0.16, 0.0115, 0.0115, 0.007, pale, 9, 6);
  }
  blob(w, 0, HY + 0.107, 0.163, 0.017, 0.017, 0.01, gold, 12, 8);
  blob(w, 0, HY + 0.107, 0.172, 0.0085, 0.0085, 0.006, 0xb5182c, 9, 6);
  blob(w, 0, HY + 0.071, 0.17, 0.008, 0.014, 0.006, gold, 8, 6);
};

/* ---- Him ---- */

export function plainMan(w: MeshWriter): void {
  person(w, { wears: 'bhoto', main: 0xd8c9aa, lower: 0x5c4a3b, wrap: null, waist: 0xcdbc9a, hair: C.hair, skin: HIS_SKIN, hands: MAN_HANDS, plain: true });
}

const topi = (w: MeshWriter): void => {
  place(w, 0, HY + 0.088, -0.02, { rz: -0.07, rx: -0.06 }, () =>
    cloth(w, 44, 18, (u, v) => {
      const a = u * TAU - Math.PI, top = 0.135 + Math.cos(a - 0.7) * 0.03;
      // Straight side, then a soft dented crown
      if (v < 0.62) { const k = v / 0.62, r = 0.193 - k * 0.02; return [Math.sin(a) * r, k * top, Math.cos(a) * r * 0.95]; }
      const k = (v - 0.62) / 0.38, r = 0.173 * (1 - k);
      return [Math.sin(a) * r, top * (1 - k) + 0.135 * k + Math.sin(k * Math.PI) * 0.012 - k * 0.03, Math.cos(a) * r * 0.95];
    }, (u, v) => {
      // Palpali Dhaka: stepped diamonds
      const x = Math.abs((Math.floor(u * 44) % 8) - 4), y = Math.abs((Math.floor(v * 18) % 8) - 4), d = x + y;
      return d === 0 ? 0xf6efe0 : d < 3 ? 0xb5182c : d === 3 ? C.gold : d < 6 ? 0x23202c : 0xc9552b;
    }));
};

const bhangra = (w: MeshWriter): void => {
  const weave = (u: number, v: number): number => (v < 0.09 || v > 0.91 ? 0xb39a6c : Math.floor(u * 60) % 5 === 0 ? 0xe2d6ba : 0xf3ecdb);
  sash(w, -1, 0.17, 0.012, weave, 54, 9, 0.0035);
  sash(w, 1, 0.17, 0.032, weave, 54, 9, 0.0035);
  // The pouch on the back
  cloth(w, 22, 14, (u, v) => {
    const a = Math.PI + (u - 0.5) * 2.1, y = 0.77 + v * 0.27, full = Math.sin(u * Math.PI) ** 0.6 * Math.sin(Math.min(1, v * 1.15) * Math.PI) ** 0.55;
    const r = bodyR(y) + 0.02 + full * 0.085 + Math.sin(u * 22) * 0.004 * (1 - v);
    return [Math.sin(a) * r, y - full * 0.025, Math.cos(a) * r * DEEP];
  }, (u, v) => (v > 0.88 ? 0xb39a6c : Math.floor(v * 14) % 4 === 0 ? 0xe2d6ba : 0xefe6d2), true);
};

const kachhad = (w: MeshWriter): void => {
  const white = 0xf6f1e6;
  w.grain = 0.006;
  cloth(w, 72, 14, (u, v) => {
    const a = u * TAU - Math.PI, y = 0.315 + v * 0.455;
    const r = between([[0.31, 0.242], [0.5, 0.232], [0.68, 0.208], [0.78, 0.196]], y) + Math.sin(a * 14 + v * 1.6) * 0.0075 * (1 - v * 0.75);
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.93];
  }, (_, v) => (v < 0.09 ? 0xe0d4bb : white));
  // The loose end folded over the front
  cloth(w, 14, 14, (u, v) => {
    const a = -0.42 + u * 0.95, y = 0.285 + (1 - u) * 0.05 + v * (0.47 - (1 - u) * 0.05);
    const r = between([[0.28, 0.262], [0.5, 0.25], [0.68, 0.224], [0.78, 0.206]], y) + Math.sin(u * 12) * 0.006 * (1 - v);
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.95];
  }, (_, v) => (v < 0.09 ? 0xe0d4bb : 0xfbf7ee), true);
  cloth(w, 44, 8, (u, v) => {
    const a = u * TAU - Math.PI, r = 0.219 + Math.sin(v * Math.PI) * 0.014 + Math.sin(v * 14 + a) * 0.003;
    return [Math.sin(a) * r, 0.735 + v * 0.1, Math.cos(a) * r * 0.95];
  }, () => 0xeee5d1);
};

/** Eyelids, drawn over the eyes for a moment now and then */
export const eyelids = (skin: number) => (w: MeshWriter): void => {
  for (const s of [-1, 1]) {
    blob(w, s * 0.062, HY - 0.011, 0.1605, 0.0225, 0.026, 0.0165, skin, 10, 7);
    rod(w, [s * 0.045, HY - 0.024, 0.1735], [s * 0.079, HY - 0.024, 0.1705], 0.003, 0.003, C.hair, 4);
  }
};

export interface Piece {
  readonly id: string;
  readonly draw: (w: MeshWriter) => void;
  /** Where to look, on the body */
  readonly look: readonly [number, number, number];
  /** How close to stand: share of the usual distance */
  readonly near: number;
}

export const HERS: readonly Piece[] = [
  { id: 'item-sirbandi-gold', draw: sirbandi, look: [0, 1.42, 0.1], near: 0.34 },
  { id: 'item-mundri-gold', draw: mundri, look: [0, 1.34, 0.1], near: 0.34 },
  { id: 'item-dhugri-floral', draw: dhugri, look: [0.01, 1.34, 0.17], near: 0.24 },
  { id: 'item-kantha-mala', draw: kantha, look: [0, 1.08, 0.15], near: 0.36 },
  { id: 'item-cholo-chaubandi', draw: cholo, look: [0, 1.0, 0.1], near: 0.46 },
  { id: 'item-ghalek-crimson', draw: ghalek, look: [0, 0.78, 0.1], near: 0.66 },
  { id: 'item-patuka-yellow', draw: patuka, look: [0, 0.74, 0.15], near: 0.42 },
];
export const HIS: readonly Piece[] = [
  { id: 'item-dhaka-topi', draw: topi, look: [0, 1.44, 0.1], near: 0.34 },
  { id: 'item-bhangra-vest', draw: bhangra, look: [0, 0.98, 0.1], near: 0.46 },
  { id: 'item-kachhad-wrap', draw: kachhad, look: [0, 0.58, 0.1], near: 0.5 },
];
