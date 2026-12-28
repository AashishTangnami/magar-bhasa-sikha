import { MeshWriter, blob, box, hip, lathe, mixHex, place, quad, rand, rod, tri } from './mesh-writer';

/**
 * Things found in a Magar hill village, built from simple shapes. Everything is an illustration made
 * from general references; colours and details are plain numbers here so a reviewer can correct them.
 */
export const C = {
  earth: 0xc99a6b, earthDark: 0xa6764c, ochre: 0xb9552f, ochreDark: 0x8d3d22, lime: 0xf3e9d8,
  thatch: 0xb8925a, thatchDark: 0x96713f, wood: 0x5d3a22, woodDark: 0x3c2516, woodPale: 0x946640,
  stone: 0xa89d8d, stoneDark: 0x857a6c, stonePale: 0xc4b9a6, slate: 0x6f7079,
  leaf: 0x55854f, leafDark: 0x3c6a45, leafPale: 0x86a95c, flower: 0xc9352f, marigold: 0xee9a26, maize: 0xf0bd42,
  crimson: 0xa8202f, maroon: 0x7c2330, navy: 0x2e3a63, gold: 0xe3ad36, sash: 0xe9bd4c, cream: 0xf1e7d3,
  skin: 0xb3754c, skinWarm: 0xa3673f, hair: 0x241813, grey: 0xb9b2a8, brass: 0xcf9738, clay: 0x9c5a37,
  water: 0x7fb7cf, snow: 0xfbf7f0, wool: 0xe8e0d0, char: 0x2f2521,
} as const;

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

const latticeWindow = (w: MeshWriter, glow: MeshWriter, x: number, y: number, z: number, sx: number, sy: number): void => {
  box(w, x, y - 0.06, z, sx + 0.16, sy + 0.14, 0.08, C.wood);
  box(glow, x, y, z + 0.035, sx, sy, 0.02, 0xffb45a);
  for (let i = 1; i < 4; i++) box(w, x - sx / 2 + (sx * i) / 4, y, z + 0.06, 0.028, sy, 0.02, C.woodDark);
  for (let i = 1; i < 3; i++) box(w, x, y + (sy * i) / 3 - 0.014, z + 0.06, sx, 0.028, 0.02, C.woodDark);
  box(w, x, y - 0.1, z + 0.05, sx + 0.24, 0.06, 0.16, C.wood);
};

const door = (w: MeshWriter, x: number, y: number, z: number, h = 1.12): void => {
  box(w, x, y, z, 0.78, h + 0.12, 0.08, C.wood);
  box(w, x, y, z + 0.03, 0.56, h, 0.05, C.woodDark);
  for (const s of [-1, 1]) box(w, x + s * 0.14, y + 0.04, z + 0.055, 0.22, h - 0.1, 0.03, 0x6d4529);
  box(w, x, y + h + 0.1, z + 0.04, 0.96, 0.08, 0.16, C.wood);
};

/** Bundles of maize drying under the eaves */
const maizeRow = (w: MeshWriter, x0: number, x1: number, y: number, z: number, n: number): void => {
  rod(w, [x0, y + 0.1, z], [x1, y + 0.1, z], 0.02, 0.02, C.wood, 5);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    const drop = 0.28 + rand(w) * 0.1;
    lathe(w, x, y - drop, z, [[0.015, 0], [0.06, 0.06], [0.07, drop * 0.6], [0.03, drop]], i % 4 === 3 ? 0xd98a2b : C.maize, 6);
  }
};

/** Two-storey hill house: ochre below, lime wash above, layered thatch. */
export function hillHouse(w: MeshWriter, glow: MeshWriter): void {
  // Raised mud veranda
  box(w, 0, 0, 0.35, 4.3, 0.26, 3.5, C.ochreDark, 0.985, 0xc4895d);
  box(w, 0.55, 0, 2.2, 1.0, 0.13, 0.36, C.stoneDark);
  box(w, 0, 0.26, 0, 3.5, 1.5, 2.3, C.ochre, 0.985);
  box(w, 0, 1.74, 0, 3.56, 0.1, 2.38, C.wood);
  box(w, 0, 1.84, 0, 3.44, 1.2, 2.26, C.lime, 0.985);
  door(w, 0.55, 0.26, 1.15);
  latticeWindow(w, glow, -0.85, 0.82, 1.15, 0.6, 0.5);
  latticeWindow(w, glow, -0.95, 2.14, 1.13, 0.62, 0.56);
  latticeWindow(w, glow, 0.85, 2.14, 1.13, 0.62, 0.56);
  place(w, 1.74, 0, 0, { ry: Math.PI / 2 }, () => {
    box(w, 0, 2.2, 0, 0.6, 0.5, 0.06, C.wood);
    box(w, 0, 2.25, 0.02, 0.44, 0.4, 0.05, C.woodDark);
  });
  // Veranda posts and beam
  for (const x of [-1.7, -0.25, 1.35, 1.95]) {
    rod(w, [x, 0.24, 1.86], [x, 2.02, 1.86], 0.06, 0.05, C.wood);
    box(w, x, 1.9, 1.86, 0.3, 0.09, 0.12, C.wood);
  }
  box(w, 0.1, 2, 1.86, 4.3, 0.1, 0.12, C.wood);
  // Lean-to roof over the veranda
  quad(w, [-2.15, 1.98, 2.2], [2.25, 1.98, 2.2], [2.1, 2.42, 1.1], [-2, 2.42, 1.1], C.thatchDark);
  quad(w, [-2, 2.36, 1.1], [2.1, 2.36, 1.1], [2.25, 1.9, 2.2], [-2.15, 1.9, 2.2], C.woodDark);
  quad(w, [-2.15, 1.9, 2.2], [2.25, 1.9, 2.2], [2.25, 1.98, 2.2], [-2.15, 1.98, 2.2], C.thatch);
  // Thatch in combed layers
  const layers = 7;
  for (let i = 0; i < layers; i++) {
    const k = i / layers, n = (i + 1) / layers;
    const L = 4.7 - k * 3.2, D = 3.5 - k * 3.25;
    const L1 = 4.7 - n * 3.2 + 0.07, D1 = Math.max(0.14, 3.5 - n * 3.25 + 0.07);
    hip(w, 0, 2.92 + k * 1.75, 0, L, D, L1, D1, 1.75 / layers + 0.05, i % 2 ? C.thatch : 0xc29d64);
  }
  rod(w, [-0.85, 4.72, 0], [0.85, 4.72, 0], 0.11, 0.11, C.thatchDark, 7);
  for (let i = 0; i < 5; i++) {
    const x = -0.7 + i * 0.35;
    rod(w, [x - 0.12, 4.62, 0.2], [x + 0.06, 4.86, -0.04], 0.03, 0.02, C.wood, 5);
  }
  maizeRow(w, -1.6, 1.75, 1.88, 2.0, 15);
}

const stoneFace = (w: MeshWriter, sx: number, sy: number, z: number, y: number, colors: readonly number[]): void => {
  for (let row = 0; row * 0.2 < sy - 0.1; row++) {
    let x = -sx / 2 + 0.02;
    while (x < sx / 2 - 0.1) {
      const len = Math.min(0.2 + rand(w) * 0.32, sx / 2 - x);
      if (rand(w) > 0.16) {
        box(w, x + len / 2, y + row * 0.2 + 0.015, z, len - 0.03, 0.16, 0.05 + rand(w) * 0.05, colors[Math.floor(rand(w) * colors.length)], 0.95);
      }
      x += len;
    }
  }
};

/** Flat-roofed stone house of the high western and northern valleys. */
export function flatHouse(w: MeshWriter, glow: MeshWriter, kind: 'kham' | 'kaike'): void {
  const wall = kind === 'kham' ? 0xb08a62 : 0xa58f76;
  const stones = kind === 'kham' ? [0xb79870, 0x9a8365, 0xc2a67e] : [0xb39f86, 0x94836d, 0xc0ae96, 0x867460];
  const beam = (y: number, L: number, z: number) => {
    for (let x = -L / 2 + 0.2; x < L / 2; x += 0.36) box(w, x, y, z, 0.1, 0.1, 0.24, C.wood);
  };
  // Lower house
  box(w, 0, 0, 0, 4.1, 1.9, 2.7, wall, 0.98);
  stoneFace(w, 3.9, 1.8, 1.35, 0.04, stones);
  place(w, 2.03, 0, 0, { ry: Math.PI / 2 }, () => stoneFace(w, 2.5, 1.8, 0, 0.04, stones));
  box(w, 0, 1.9, 0, 4.5, 0.2, 3.1, C.wood);
  beam(1.86, 4.3, 1.5);
  box(w, 0, 2.1, 0, 4.6, 0.18, 3.2, 0xbb966a, 0.985);
  door(w, 0.7, 0, 1.4);
  latticeWindow(w, glow, -0.85, 0.75, 1.39, 0.62, 0.5);
  // Upper room, set back so the lower roof is a terrace
  place(w, -0.72, 2.28, -0.5, {}, () => {
    box(w, 0, 0, 0, 2.5, 1.45, 1.8, kind === 'kham' ? C.lime : wall, 0.98);
    if (kind === 'kaike') stoneFace(w, 2.3, 1.35, 0.9, 0.04, stones);
    else box(w, 0, 0, 0, 2.54, 0.4, 1.84, C.ochre, 0.99);
    box(w, 0, 1.45, 0, 2.9, 0.16, 2.2, C.wood);
    beam(1.42, 2.8, 1.02);
    box(w, 0, 1.61, 0, 3, 0.16, 2.3, 0xbb966a, 0.985);
    latticeWindow(w, glow, -0.55, 0.5, 0.92, 0.5, 0.5);
    box(w, 0.6, 0, 0.92, 0.56, 1.05, 0.05, C.wood);
    box(w, 0.6, 0, 0.95, 0.42, 0.96, 0.04, C.woodDark);
    if (kind === 'kaike') firewoodEdge(w, 2.9, 2.2, 1.77);
  });
  if (kind === 'kaike') {
    place(w, 0, 2.28, 0, {}, () => firewoodEdge(w, 4.5, 3.1, 0, true));
  } else {
    // Harvest drying on the terrace roof
    lathe(w, 1.3, 2.28, 0.45, [[0.62, 0], [0.6, 0.05], [0.3, 0.12], [0, 0.14]], C.maize, 18);
    lathe(w, 1.55, 2.28, -0.75, [[0.42, 0], [0.4, 0.04], [0.2, 0.09], [0, 0.1]], 0xb5352b, 16);
    lathe(w, 0.75, 2.28, 0.95, [[0.3, 0], [0.28, 0.04], [0, 0.08]], 0xc99a4e, 14);
  }
  notchedLadder(w, 1.95, 0, 1.95, 2.3);
}

/** Split logs stacked along the roof edge, as in the upper valleys */
const firewoodEdge = (w: MeshWriter, L: number, D: number, y: number, open = false): void => {
  for (let x = -L / 2 + 0.1; x < L / 2; x += 0.13) {
    const n = 1 + Math.floor(rand(w) * 2.4);
    if (open && x > 0.75 && x < 2.05) continue;
    for (let k = 0; k < n; k++)
      rod(w, [x, y + 0.07 + k * 0.11, D / 2 - 0.02 + rand(w) * 0.06], [x, y + 0.07 + k * 0.11, D / 2 - 0.42], 0.055, 0.05, k % 2 ? C.woodPale : 0x7a5334, 5);
  }
};

const notchedLadder = (w: MeshWriter, x: number, y: number, z: number, h: number): void => {
  const lean = 0.55;
  rod(w, [x, y, z], [x, y + h + 0.25, z - lean], 0.11, 0.09, C.woodPale, 7);
  for (let i = 1; i < 9; i++) box(w, x, y + (h * i) / 9, z + 0.07 - (lean * i) / 9, 0.2, 0.045, 0.12, C.wood);
};

/** Tall pole with a narrow cloth, as an actor so the wind can move it */
export function clothPole(w: MeshWriter, h: number, cloth: number): void {
  rod(w, [0, 0, 0], [0, h, 0], 0.045, 0.025, C.woodPale, 6);
  const parts = 9;
  for (let i = 0; i < parts; i++) {
    const y0 = h * 0.28 + (h * 0.7 * i) / parts, y1 = h * 0.28 + (h * 0.7 * (i + 1)) / parts;
    const a0 = Math.sin(i * 0.9) * 0.07, a1 = Math.sin((i + 1) * 0.9) * 0.07;
    quad(w, [0.03, y0, 0], [0.42, y0, a0], [0.42, y1, a1], [0.03, y1, 0], cloth);
    quad(w, [0.03, y1, 0], [0.42, y1, a1], [0.42, y0, a0], [0.03, y0, 0], cloth);
  }
}

/** A house small enough to sit on a far terrace */
export function farHouse(w: MeshWriter, glow: MeshWriter, kind: 'thatch' | 'flat'): void {
  box(w, 0, 0, 0, 1.2, 0.42, 0.8, kind === 'thatch' ? C.ochre : 0xa58f76);
  box(w, 0, 0.42, 0, 1.18, 0.36, 0.78, kind === 'thatch' ? C.lime : 0xb39f86);
  box(glow, -0.25, 0.5, 0.395, 0.16, 0.16, 0.02, 0xffb45a);
  box(glow, 0.25, 0.5, 0.395, 0.16, 0.16, 0.02, 0xffb45a);
  if (kind === 'thatch') {
    hip(w, 0, 0.76, 0, 1.6, 1.15, 0.6, 0.06, 0.52, C.thatch);
  } else box(w, 0, 0.78, 0, 1.4, 0.1, 1, C.wood);
}

/* ------------------------------------------------------------------ */
/* Plants and land                                                     */
/* ------------------------------------------------------------------ */

export function gurans(w: MeshWriter, bloom: boolean): void {
  rod(w, [0, 0, 0], [0.06, 0.85, 0], 0.13, 0.09, 0x6f4c33);
  rod(w, [0.06, 0.8, 0], [-0.4, 1.4, 0.1], 0.08, 0.04, 0x6f4c33);
  rod(w, [0.06, 0.8, 0], [0.45, 1.45, -0.1], 0.08, 0.04, 0x6f4c33);
  const crowns = [[0, 1.85, 0, 0.62], [-0.52, 1.55, 0.12, 0.46], [0.55, 1.6, -0.05, 0.5], [0.1, 1.5, 0.4, 0.42], [-0.1, 2.15, -0.15, 0.4]];
  for (const [x, y, z, r] of crowns) {
    blob(w, x, y, z, r, r * 0.82, r, (_t, up) => (up > 0.62 ? 0x6b9a58 : up > 0.3 ? C.leaf : C.leafDark), 11, 7);
    if (!bloom) continue;
    for (let i = 0; i < 9; i++) {
      const a = rand(w) * 6.283, b = 0.25 + rand(w) * 1.15;
      const px = x + Math.sin(b) * Math.sin(a) * r, py = y + Math.cos(b) * r * 0.82, pz = z + Math.sin(b) * Math.cos(a) * r;
      blob(w, px, py, pz, 0.085, 0.075, 0.085, i % 3 ? C.flower : 0xe0564a, 6, 4);
    }
  }
}

export function pine(w: MeshWriter, h: number): void {
  rod(w, [0, 0, 0], [0, h * 0.4, 0], 0.09, 0.07, 0x5d432f, 6);
  for (let i = 0; i < 4; i++) {
    const y = h * (0.2 + i * 0.2), r = h * (0.26 - i * 0.052);
    lathe(w, 0, y, 0, [[r, 0], [r * 0.45, h * 0.17], [0, h * 0.32]], i % 2 ? 0x47705a : 0x3d644f, 9);
  }
}

export function bush(w: MeshWriter, r: number, color: number): void {
  blob(w, 0, r * 0.6, 0, r, r * 0.75, r, color, 9, 6);
  blob(w, r * 0.7, r * 0.45, r * 0.2, r * 0.6, r * 0.5, r * 0.6, color, 8, 5);
}

export function marigolds(w: MeshWriter): void {
  lathe(w, 0, 0, 0, [[0.13, 0], [0.18, 0.16], [0.19, 0.2], [0.15, 0.2]], C.clay, 10);
  blob(w, 0, 0.27, 0, 0.19, 0.13, 0.19, C.leaf, 8, 5);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.04 + (i / 9) * 0.15;
    blob(w, Math.sin(a) * r, 0.36 + rand(w) * 0.07 - r * 0.3, Math.cos(a) * r, 0.052, 0.045, 0.052, i % 3 ? C.marigold : 0xf4b83c, 6, 4);
  }
}

export function haystack(w: MeshWriter): void {
  rod(w, [0, 0, 0], [0, 2.35, 0], 0.06, 0.04, C.wood);
  lathe(w, 0, 0.1, 0, [[0.55, 0], [0.72, 0.35], [0.7, 0.8], [0.45, 1.4], [0.1, 1.95]], (t, up) => ((Math.floor(t * 28) + Math.floor(up * 9)) % 2 ? 0xd9b362 : 0xcba353), 28);
}

/** Jagged far range; faces above the snow line are white. */
export function range(
  w: MeshWriter,
  z: number, x0: number, x1: number, baseY: number, height: number,
  snowAt: number, rock: number, rockDark: number, phase: number
): void {
  const nx = 46, nz = 7;
  const depth = height * 1.1;
  const hs = new Float32Array((nx + 1) * (nz + 1));
  for (let i = 0; i <= nx; i++) {
    const u = i / nx;
    const peaks =
      0.45 + 0.3 * Math.abs(Math.sin(u * 7.3 + phase)) + 0.22 * Math.abs(Math.sin(u * 15.1 + phase * 1.9)) + 0.1 * Math.sin(u * 31 + phase);
    for (let j = 0; j <= nz; j++) {
      const v = j / nz;
      hs[i * (nz + 1) + j] = baseY + height * peaks * v ** 1.35 * (1 - (1 - v) * 0.15) + (j > 0 && j < nz ? (rand(w) - 0.5) * height * 0.16 : 0);
    }
  }
  const at = (i: number, j: number): [number, number, number] => [
    x0 + ((x1 - x0) * (i + (j % 2) * 0.4)) / nx, hs[i * (nz + 1) + j], z - (j / nz) * depth,
  ];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      const colour = (p: number, q: number, r: number) => {
        const y = (p + q + r) / 3 - baseY;
        const line = height * snowAt + (rand(w) - 0.5) * height * 0.14;
        return y > line ? C.snow : y > line * 0.7 ? rock : rockDark;
      };
      tri(w, a, b, c, colour(a[1], b[1], c[1]));
      tri(w, a, c, d, colour(a[1], c[1], d[1]));
    }
}

/* ------------------------------------------------------------------ */
/* Household things                                                    */
/* ------------------------------------------------------------------ */

export function hearth(w: MeshWriter): void {
  lathe(w, 0, 0, 0, [[0.62, 0], [0.6, 0.06], [0.4, 0.07], [0, 0.05]], 0x7d5a40, 16);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    blob(w, Math.sin(a) * 0.5, 0.09, Math.cos(a) * 0.5, 0.13, 0.11, 0.13, i % 2 ? C.stone : C.stoneDark, 7, 5);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + 0.3;
    rod(w, [Math.sin(a) * 0.42, 0.09, Math.cos(a) * 0.42], [Math.sin(a) * -0.06, 0.24, Math.cos(a) * -0.06], 0.055, 0.045, i % 2 ? C.wood : 0x744a2c, 6);
  }
}

export function kettleTripod(w: MeshWriter): void {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + 0.5;
    rod(w, [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], [0, 1.15, 0], 0.025, 0.02, C.woodDark, 5);
  }
  rod(w, [0, 1.12, 0], [0, 0.8, 0], 0.012, 0.012, C.char, 4);
  lathe(w, 0, 0.52, 0, [[0.1, 0], [0.19, 0.05], [0.2, 0.15], [0.13, 0.24], [0.07, 0.26], [0, 0.3]], C.char, 12);
}

export function gagri(w: MeshWriter, color: number = C.brass): void {
  lathe(w, 0, 0, 0, [[0.09, 0], [0.19, 0.08], [0.225, 0.2], [0.16, 0.32], [0.075, 0.37], [0.07, 0.43], [0.13, 0.48]], color, 16);
}

/** Stone water spout; water falls from (0.34, 0.86, 0.5) */
export function dhara(w: MeshWriter): void {
  box(w, 0, 0, -0.1, 1.7, 1.35, 0.55, C.stoneDark, 0.97);
  place(w, 0, 0, 0.18, {}, () => stoneFace(w, 1.65, 1.3, 0, 0.03, [C.stone, C.stonePale, 0x978b7a]));
  box(w, 0, 1.35, -0.08, 1.9, 0.14, 0.75, C.stonePale);
  box(w, 0.2, 0.86, 0.36, 0.2, 0.14, 0.55, C.slate);
  box(w, 0.2, 0.97, 0.38, 0.1, 0.04, 0.5, C.water);
  box(w, 0.1, 0, 0.75, 1.5, 0.16, 0.95, C.stone);
  box(w, 0.1, 0.13, 0.75, 1.24, 0.05, 0.7, C.water);
}

export function doko(w: MeshWriter): void {
  lathe(w, 0, 0, 0, [[0.13, 0], [0.2, 0.2], [0.29, 0.46], [0.31, 0.5], [0.25, 0.5]], (t, up) => ((Math.floor(t * 18) + Math.floor(up * 9)) % 2 ? 0xc99c5c : 0xa67b42), 18);
}

export function madal(w: MeshWriter): void {
  place(w, 0, 0, 0, { rz: Math.PI / 2 }, () => {
    lathe(w, 0, -0.36, 0, [[0.125, 0], [0.165, 0.14], [0.175, 0.34], [0.15, 0.58], [0.11, 0.72]], (t, up) => (up < 0.08 || up > 0.93 ? C.cream : Math.floor(t * 16) % 4 === 0 ? 0xd8b274 : 0x8a4a28), 16);
    lathe(w, 0, 0.36, 0, [[0.11, 0], [0, 0.012]], C.cream, 14);
    lathe(w, 0, 0.372, 0, [[0.05, 0], [0, 0.008]], C.char, 12);
  });
}

export function straw(w: MeshWriter, sx: number, sz: number): void {
  const strips = Math.round(sx / 0.16);
  for (let i = 0; i < strips; i++)
    box(w, -sx / 2 + (i + 0.5) * (sx / strips), 0, 0, sx / strips - 0.012, 0.035, sz, i % 2 ? 0xdcbc7c : 0xcfab67);
  for (const s of [-1, 1]) box(w, 0, 0.005, (s * sz) / 2, sx, 0.04, 0.07, C.crimson);
}

export function leafPlate(w: MeshWriter, food: 'batuk' | 'tarul' | 'sel'): void {
  lathe(w, 0, 0, 0, [[0.16, 0], [0.24, 0.03], [0.23, 0.045], [0, 0.02]], 0x5d8a45, 12);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7, x = Math.sin(a) * 0.09, z = Math.cos(a) * 0.09;
    if (food === 'batuk') blob(w, x, 0.075, z, 0.062, 0.04, 0.062, 0x7a4a2a, 8, 5);
    else if (food === 'tarul') blob(w, x, 0.075, z, 0.04, 0.04, 0.085, 0xe9d9bd, 7, 5);
    else ring(w, x, 0.06 + i * 0.022, z, 0.08, 0.022, 0xc67f36);
  }
}

export function ring(w: MeshWriter, x: number, y: number, z: number, r: number, tube: number, color: number): void {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283;
    rod(w, [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], tube, tube, color, 5);
  }
}

export function drystone(w: MeshWriter, length: number, h: number): void {
  for (let row = 0; row * 0.16 < h; row++) {
    let x = -length / 2;
    while (x < length / 2) {
      const l = 0.2 + rand(w) * 0.26;
      box(w, x + l / 2, row * 0.16, (rand(w) - 0.5) * 0.07, l - 0.02, 0.15, 0.3 + rand(w) * 0.08, [C.stone, C.stoneDark, C.stonePale][Math.floor(rand(w) * 3)], 0.93);
      x += l;
    }
  }
}

/* ------------------------------------------------------------------ */
/* People and animals                                                  */
/* ------------------------------------------------------------------ */

export interface PersonLook {
  readonly wears: 'gunyu' | 'bhoto';
  readonly main: number;
  readonly lower: number;
  /** Colour of the cloth worn across the body, or null */
  readonly wrap: number | null;
  readonly waist: number;
  readonly hair: number;
  readonly hat?: 'topi' | 'sirbandi' | 'wool' | null;
  readonly seated?: boolean;
  /** Undressed for the wardrobe: no jewellery and no skirt, and a face that can be seen up close */
  readonly plain?: boolean;
  readonly skin?: number;
  /** Where the hands are: [right hand, left hand] seen by the viewer as left and right */
  readonly hands: readonly [readonly [number, number, number], readonly [number, number, number]];
}

/** Outline of the body resampled finely enough for a painted cloth border */
const TORSO: readonly (readonly [number, number])[] = (() => {
  const key = [[0.165, 0], [0.182, 0.1], [0.186, 0.2], [0.16, 0.3], [0.085, 0.36], [0.06, 0.4]];
  const out: [number, number][] = [];
  for (let i = 0; i < 20; i++) {
    const y = (0.4 * i) / 19;
    let k = 0;
    while (k < key.length - 2 && key[k + 1][1] < y) k++;
    const t = (y - key[k][1]) / (key[k + 1][1] - key[k][1]);
    out.push([key[k][0] + (key[k + 1][0] - key[k][0]) * t, y]);
  }
  return out;
})();

const dhakaPaint = (t: number, up: number): number => {
  const k = (Math.floor(t * 24) + Math.floor(up * 5)) % 4;
  return k === 0 ? C.gold : k === 2 ? C.navy : C.crimson;
};

/** One arm: shoulder, elbow, hand */
export const armOf = (hands: PersonLook['hands'], k: number, drop = 0): [number, number, number][] => {
  const s = k === 0 ? -1 : 1, h = hands[k];
  const shoulder: [number, number, number] = [s * 0.155, 1.075 + drop, 0], hand: [number, number, number] = [h[0], h[1] + drop, h[2]];
  return [shoulder, [(shoulder[0] + hand[0]) / 2 + s * 0.085, (shoulder[1] + hand[1]) / 2 - 0.055, (shoulder[2] + hand[2]) / 2 - 0.02], hand];
};

/** A clay figure about 1.55 units tall, facing +z, feet at the origin. */
export function person(w: MeshWriter, look: PersonLook): void {
  const grain = w.grain;
  w.grain = 0.018;
  const skin = look.skin ?? C.skin;
  const woman = look.wears === 'gunyu';
  const drop = look.seated ? -0.44 : 0;

  if (look.seated) {
    blob(w, 0, 0.13, 0.06, woman ? 0.44 : 0.4, 0.17, 0.36, (t, up) => (woman && up < 0.4 && Math.floor(t * 20) % 2 ? C.crimson : look.lower), 18, 8);
    for (const s of [-1, 1]) blob(w, s * 0.24, 0.14, 0.24, 0.17, 0.12, 0.15, look.lower, 10, 6);
  } else if (woman) {
    for (const s of [-1, 1]) blob(w, s * 0.09, 0.035, 0.1, 0.065, 0.04, 0.11, skin, 8, 5);
    if (!look.plain) lathe(
      w, 0, 0.03, 0,
      [[0.27, 0], [0.31, 0.02], [0.305, 0.1], [0.265, 0.3], [0.215, 0.55], [0.17, 0.73]],
      (t, up) => (up < 0.1 ? C.gold : up < 0.2 ? (Math.floor(t * 28) % 2 ? C.crimson : C.gold) : Math.floor(t * 14) % 2 ? look.lower : look.lower + 0x060606),
      28
    );
  } else {
    for (const s of [-1, 1]) {
      rod(w, [s * 0.09, 0.02, 0], [s * 0.1, 0.46, 0], 0.055, 0.075, skin, 8);
      blob(w, s * 0.09, 0.035, 0.05, 0.06, 0.04, 0.11, skin, 8, 5);
    }
    lathe(w, 0, 0.36, 0, [[0.2, 0], [0.215, 0.08], [0.19, 0.26], [0.17, 0.42]], look.lower, 16);
  }

  // Waist cloth, then the body with the wrap painted as a diagonal
  lathe(w, 0, 0.71 + drop, 0, [[0.17, 0], [0.19, 0.03], [0.185, 0.1], [0.165, 0.13]], look.waist, 16, 0.86);
  const cross = (t: number, up: number): number => {
    const lean = Math.sin(t * Math.PI * 2) * 0.42 + 0.42;
    if (look.wrap !== null && Math.abs(up - lean) < 0.17) return Math.abs(up - lean) > 0.125 ? C.gold : look.wrap;
    return look.main;
  };
  lathe(w, 0, 0.81 + drop, 0, TORSO, cross, 36, 0.84);
  if (woman && !look.plain) {
    ring(w, 0, 1.165 + drop, 0.012, 0.1, 0.018, C.crimson);
    ring(w, 0, 1.135 + drop, 0.03, 0.125, 0.014, C.gold);
  }

  // Head
  const hy = 1.375 + drop;
  rod(w, [0, 1.12 + drop, 0], [0, 1.24 + drop, 0.005], 0.062, 0.062, skin, 9);
  blob(w, 0, hy, 0, 0.178, 0.192, 0.172, skin, 18, 12);
  if (look.hat !== 'wool') blob(w, 0, hy + 0.045, -0.042, 0.194, 0.18, 0.17, look.hair, 18, 12);
  for (const s of [-1, 1]) {
    blob(w, s * 0.062, hy - 0.012, 0.16, 0.0165, 0.021, 0.013, 0x1c1210, 7, 5);
    if (!look.plain) blob(w, s * 0.105, hy - 0.062, 0.133, 0.03, 0.02, 0.014, woman ? 0xc2714f : 0xb06a45, 7, 5);
    blob(w, s * 0.176, hy - 0.02, 0.0, 0.026, 0.04, 0.03, skin, 7, 5);
  }
  blob(w, 0, hy - 0.045, 0.172, 0.019, 0.023, 0.02, skin, 7, 5);
  // A small smile
  if (!look.plain) for (let i = -2; i <= 2; i++) blob(w, i * 0.0125, hy - 0.093 + i * i * 0.0021, 0.1545 - i * i * 0.0012, 0.0085, 0.006, 0.006, 0x7a2f26, 5, 4);
  if (woman) {
    blob(w, 0, hy + 0.05, -0.225, 0.092, 0.092, 0.085, look.hair, 10, 7);
    if (!look.plain) for (const s of [-1, 1]) place(w, s * 0.186, hy - 0.085, 0.004, { rx: Math.PI / 2, s: 1 }, () => ring(w, 0, 0, 0, 0.034, 0.011, C.gold));
    if (!look.plain) blob(w, 0.03, hy - 0.058, 0.184, 0.009, 0.009, 0.007, C.gold, 5, 4);
  }
  if (look.plain) for (const s of [-1, 1]) {
    place(w, s * 0.1, hy - 0.06, 0.13, { ry: s * 0.62, rx: 0.29 }, () => blob(w, 0, 0, 0, 0.034, 0.025, 0.006, mixHex(skin, 0xc4513c, woman ? 0.28 : 0.16), 14, 8));
    // Half of a smile
    for (let i = 0; i < 4; i++) {
      const x = i * 0.011, next = x + 0.011, y = (v: number) => hy - 0.096 + v * v * 7.5, z = (v: number) => 0.155 - v * v * 5;
      rod(w, [s * x, y(x), z(x)], [s * next, y(next), z(next)], 0.0058 - i * 0.0009, 0.0049 - i * 0.0009, woman ? 0x9c2f30 : 0x74352a, 7);
    }
    blob(w, s * 0.062 + 0.006, hy - 0.004, 0.1725, 0.005, 0.006, 0.003, 0xffffff, 6, 4);
    rod(w, [s * 0.038, hy + 0.042, 0.164], [s * 0.066, hy + 0.046, 0.158], 0.0042, 0.0052, look.hair, 5);
    rod(w, [s * 0.066, hy + 0.046, 0.158], [s * 0.096, hy + 0.036, 0.147], 0.0052, 0.002, look.hair, 5);
  }
  if (look.hat === 'topi') {
    place(w, 0, hy + 0.1, -0.02, { rz: -0.1 }, () => lathe(w, 0, 0, 0, [[0.184, 0], [0.188, 0.06], [0.165, 0.17], [0.09, 0.2], [0, 0.205]], dhakaPaint, 24));
  } else if (look.hat === 'wool') {
    lathe(w, 0, hy + 0.05, -0.02, [[0.196, 0], [0.2, 0.05], [0.17, 0.14], [0.08, 0.2], [0, 0.21]], 0x5a4032, 18);
  } else if (look.hat === 'sirbandi') {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.24;
      blob(w, Math.sin(a) * 0.187, hy + 0.105 - Math.abs(i) * 0.008, Math.cos(a) * 0.16, 0.022, i === 0 ? 0.04 : 0.024, 0.016, C.gold, 6, 4);
    }
    blob(w, 0, hy + 0.2, 0.05, 0.05, 0.026, 0.05, C.gold, 8, 5);
  }

  for (let k = 0; k < 2; k++) {
    const [shoulder, elbow, hand] = armOf(look.hands, k, drop);
    blob(w, ...shoulder, 0.062, 0.062, 0.062, look.main, 9, 6);
    rod(w, shoulder, elbow, 0.058, 0.05, look.main, 9);
    blob(w, ...elbow, 0.05, 0.05, 0.05, look.main, 8, 6);
    rod(w, elbow, hand, 0.047, 0.034, woman ? look.main : skin, 9);
    if (woman && !look.plain) blob(w, hand[0] + (elbow[0] - hand[0]) * 0.16, hand[1] + (elbow[1] - hand[1]) * 0.16, hand[2] + (elbow[2] - hand[2]) * 0.16, 0.042, 0.042, 0.042, C.gold, 8, 5);
    blob(w, ...hand, 0.043, 0.043, 0.043, skin, 9, 6);
    if (look.plain) {
      const s = k === 0 ? -1 : 1, near = (t: number): [number, number, number] => [elbow[0] + (hand[0] - elbow[0]) * t, elbow[1] + (hand[1] - elbow[1]) * t, elbow[2] + (hand[2] - elbow[2]) * t];
      blob(w, hand[0] - s * 0.026, hand[1] + 0.004, hand[2] + 0.03, 0.015, 0.024, 0.017, skin, 9, 6);
      if (!woman) rod(w, near(-0.05), near(0.3), 0.056, 0.055, look.main, 14);
    }
  }
  w.grain = grain;
}

/** Hill sheep: a round fleece on short dark legs, head held low */
export function sheep(w: MeshWriter): void {
  const face = 0x4a3a31;
  for (const [x, z] of [[-0.2, 0.11], [-0.2, -0.11], [0.2, 0.11], [0.2, -0.11]]) rod(w, [x, 0, z], [x, 0.3, z], 0.03, 0.042, face, 6);
  blob(w, 0, 0.44, 0, 0.38, 0.25, 0.25, C.wool, 14, 9);
  for (const [x, y, z] of [[-0.24, 0.5, 0.1], [-0.05, 0.6, 0.06], [0.16, 0.56, 0.1], [-0.2, 0.54, -0.1], [0.08, 0.58, -0.1], [0.02, 0.4, 0.18], [-0.2, 0.38, 0.16], [0.22, 0.4, 0.14]])
    blob(w, x, y, z, 0.15, 0.12, 0.13, C.wool, 8, 6);
  blob(w, 0.4, 0.56, 0, 0.13, 0.12, 0.115, C.wool, 9, 6);
  blob(w, 0.5, 0.5, 0, 0.11, 0.085, 0.075, face, 9, 7);
  for (const s of [-1, 1]) {
    blob(w, 0.42, 0.54, s * 0.13, 0.03, 0.025, 0.07, face, 6, 4);
    blob(w, 0.54, 0.535, s * 0.055, 0.013, 0.016, 0.01, 0xf2ece0, 5, 4);
  }
}

export function goat(w: MeshWriter, coat: number, horns = true): void {
  for (const [x, z] of [[-0.24, 0.1], [-0.24, -0.1], [0.24, 0.1], [0.24, -0.1]]) rod(w, [x, 0, z], [x * 0.95, 0.4, z], 0.032, 0.05, horns ? 0x4c3a30 : 0x5b4a40, 6);
  blob(w, 0, 0.52, 0, 0.4, 0.21, 0.19, coat, 14, 9);
  rod(w, [0.3, 0.6, 0], [0.48, 0.86, 0], 0.11, 0.08, coat, 9);
  blob(w, 0.56, 0.9, 0, 0.16, 0.09, 0.08, coat, 10, 7);
  for (const s of [-1, 1]) {
    blob(w, 0.46, 0.93, s * 0.11, 0.035, 0.025, 0.075, coat, 7, 5);
    blob(w, 0.6, 0.93, s * 0.07, 0.013, 0.016, 0.01, 0x15100e, 5, 4);
    if (horns) rod(w, [0.48, 0.97, s * 0.045], [0.36, 1.14, s * 0.08], 0.024, 0.008, 0x5a4a3c, 6);
  }
  if (horns) lathe(w, 0.63, 0.7, 0, [[0.005, 0], [0.026, 0.13]], 0xe8dfd0, 6);
  rod(w, [-0.38, 0.6, 0], [-0.47, 0.7, 0], 0.04, 0.015, coat, 6);
}

export function dog(w: MeshWriter): void {
  const coat = 0xb98a55;
  for (const [x, z] of [[-0.18, 0.07], [-0.18, -0.07], [0.18, 0.07], [0.18, -0.07]]) rod(w, [x, 0, z], [x, 0.26, z], 0.028, 0.042, coat, 6);
  blob(w, 0, 0.33, 0, 0.29, 0.13, 0.12, coat, 12, 8);
  rod(w, [0.22, 0.38, 0], [0.31, 0.5, 0], 0.085, 0.07, coat, 8);
  blob(w, 0.34, 0.54, 0, 0.115, 0.1, 0.095, coat, 11, 8);
  blob(w, 0.44, 0.51, 0, 0.075, 0.045, 0.05, 0xe6d2b0, 8, 6);
  blob(w, 0.51, 0.525, 0, 0.018, 0.016, 0.02, 0x17100d, 6, 4);
  for (const s of [-1, 1]) {
    blob(w, 0.41, 0.575, s * 0.052, 0.013, 0.016, 0.01, 0x17100d, 5, 4);
    lathe(w, 0.3, 0.59, s * 0.07, [[0.04, 0], [0.025, 0.06], [0, 0.11]], 0x8a5f36, 7);
  }
  rod(w, [-0.27, 0.39, 0], [-0.38, 0.56, 0], 0.035, 0.018, coat, 7);
  rod(w, [-0.38, 0.56, 0], [-0.31, 0.65, 0], 0.024, 0.012, 0xe6d2b0, 7);
}

export function hen(w: MeshWriter, color: number): void {
  for (const s of [-1, 1]) rod(w, [0, 0, s * 0.03], [0, 0.09, s * 0.03], 0.009, 0.009, C.marigold, 4);
  blob(w, 0, 0.16, 0, 0.12, 0.09, 0.08, color, 10, 7);
  rod(w, [0.07, 0.18, 0], [0.11, 0.28, 0], 0.045, 0.03, color, 7);
  blob(w, 0.115, 0.3, 0, 0.035, 0.035, 0.032, color, 7, 5);
  lathe(w, 0.115, 0.325, 0, [[0.016, 0], [0, 0.035]], C.flower, 5);
  rod(w, [0.14, 0.3, 0], [0.18, 0.29, 0], 0.012, 0.002, C.marigold, 5);
  rod(w, [-0.09, 0.18, 0], [-0.17, 0.29, 0], 0.05, 0.02, 0x3a2a20, 6);
}

/* ------------------------------------------------------------------ */
/* Gol ghar: the round house                                           */
/* ------------------------------------------------------------------ */

const TAU = Math.PI * 2;
const straws = [0xb8925a, 0xc7a368, 0xa9824c, 0xbd9860, 0xd0ae74];

/** Combed thatch on a round roof: overlapping skirts from the eave to the top. */
const roundThatch = (w: MeshWriter, r0: number, y0: number, r1: number, y1: number, layers: number, n: number, bow = 0): void => {
  const at = (k: number): [number, number] => [r0 + (r1 - r0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * bow];
  const grain = w.grain;
  w.grain = 0.11;
  for (let i = 0; i < layers; i++) {
    const [ra, ya] = at(i / layers), [rb, yb] = at((i + 1) / layers);
    const lip = i === 0 ? 0.13 : 0.055;
    const tone = (t: number) => straws[(Math.floor(t * n) * 7 + i * 3) % 5];
    lathe(w, 0, ya - lip, 0, [[ra, 0], [ra + 0.015, lip]], (t) => (Math.floor(t * n) % 3 ? 0x8d6c3d : 0x9f7c49), n);
    lathe(w, 0, ya, 0, [[ra + 0.015, 0], [Math.max(0, rb - 0.02), yb - ya + 0.03]], tone, n);
  }
  w.grain = grain;
  // Dark underside
  lathe(w, 0, y0 - 0.12, 0, [[Math.max(0.01, r1), (y1 - y0) * 0.86], [r0 - 0.02, 0]], C.woodDark, 48);
  // Straw ends hanging from the eave
  const ends = Math.round(n * 1.1);
  for (let i = 0; i < ends; i++) {
    const a = (i / ends) * TAU + rand(w) * 0.03;
    const s = Math.sin(a), c = Math.cos(a), l = 0.07 + rand(w) * 0.09;
    rod(w, [s * (r0 - 0.01), y0 - 0.08, c * (r0 - 0.01)], [s * (r0 + 0.045), y0 - 0.12 - l, c * (r0 + 0.045)], 0.024, 0.008, straws[i % 5], 3);
  }
};

/** Two-storey round house: clay and lime walls, a veranda all the way round, two roofs of combed thatch. `n` is how finely it is cut. */
export function golGhar(w: MeshWriter, glow: MeshWriter, n = 72): void {
  const R = 1.6, clay = 0xab3222, cream = 0xf0e4cd;
  // Earthen plinth with a worn top, and a stone step
  lathe(w, 0, 0, 0, [[2.72, 0], [2.68, 0.3]], (t) => (Math.floor(t * 60) % 4 ? 0xb06a3c : 0xa45f34), 60);
  lathe(w, 0, 0.3, 0, [[2.68, 0], [0, 0.012]], 0xcf9263, 60);
  box(w, 0.1, 0, 2.86, 1.15, 0.15, 0.42, C.stoneDark, 0.95, C.stonePale);
  // One wall, two storeys: clay below, lime above, on each
  const wall = (y: number, h: number, color: number, r = R) => lathe(w, 0, y, 0, [[r, 0], [r, h]], color, 60);
  wall(0.3, 1.02, clay, R + 0.012);
  wall(1.32, 1.0, cream);
  wall(2.32, 0.72, clay, R + 0.012);
  wall(3.04, 0.62, cream);
  lathe(w, 0, 2.98, 0, [[R + 0.05, 0], [R + 0.05, 0.08]], C.woodDark, 60);
  // Doorway and windows
  place(w, 0, 0.3, R - 0.02, {}, () => {
    box(w, 0, 0, 0, 0.8, 1.42, 0.1, C.woodDark);
    box(w, 0, 0, 0.03, 0.58, 1.3, 0.05, 0x1f130c);
    for (const s of [-1, 1]) box(w, s * 0.36, 0, 0.09, 0.1, 1.42, 0.1, C.wood);
    box(w, 0, 1.38, 0.09, 0.98, 0.1, 0.14, C.wood);
  });
  for (const a of [-0.86, 0.86]) place(w, 0, 0, 0, { ry: a }, () => place(glow, 0, 0, 0, { ry: a }, () => latticeWindow(w, glow, 0, 0.92, R - 0.02, 0.44, 0.46)));
  for (const a of [-0.62, 0.34]) place(w, 0, 0, 0, { ry: a }, () => place(glow, 0, 0, 0, { ry: a }, () => latticeWindow(w, glow, 0, 2.5, R - 0.01, 0.5, 0.42)));
  // Veranda: twelve posts carry the skirt roof, which is fixed to the wall
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU, s = Math.sin(a) * 2.42, c = Math.cos(a) * 2.42;
    rod(w, [s, 0.3, c], [s, 1.86, c], 0.06, 0.052, C.woodDark, 8);
    lathe(w, s, 0.3, c, [[0.1, 0], [0.09, 0.08], [0.06, 0.09]], C.char, 8);
    place(w, s, 1.7, c, { ry: a + Math.PI / 2 }, () => box(w, 0, 0, 0, 0.1, 0.1, 0.42, C.woodDark));
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, b = ((i + 1) / 24) * TAU;
    rod(w, [Math.sin(a) * 2.42, 1.86, Math.cos(a) * 2.42], [Math.sin(b) * 2.42, 1.86, Math.cos(b) * 2.42], 0.05, 0.05, C.woodDark, 5);
  }
  roundThatch(w, 2.98, 1.78, R + 0.02, 2.5, 6, n);
  // Rafters bracing the top roof, then the roof itself
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU, s = Math.sin(a), c = Math.cos(a);
    rod(w, [s * R, 3.2, c * R], [s * 2.16, 3.52, c * 2.16], 0.035, 0.03, C.woodDark, 5);
  }
  roundThatch(w, 2.38, 3.5, 0.14, 4.92, 8, n, 0.16);
  lathe(w, 0, 4.9, 0, [[0.2, 0], [0.16, 0.1], [0.05, 0.24], [0, 0.26]], C.thatchDark, 12);
  // Maize drying under the eaves, on both sides of the way in
  for (let i = 0; i < 24; i++) {
    const a = -1.5 + (i / 23) * 3;
    if (Math.abs(a) < 0.16) continue;
    const drop = 0.4 + rand(w) * 0.12;
    lathe(w, Math.sin(a) * 2.6, 1.74 - drop, Math.cos(a) * 2.6, [[0.015, 0], [0.065, 0.07], [0.075, drop * 0.6], [0.03, drop]], i % 4 === 3 ? 0xd98a2b : C.maize, 6);
  }
  // Lantern by the door
  place(w, 0.62, 1.5, 2.3, {}, () => {
    rod(w, [0, 0.3, 0], [0, 0.12, 0], 0.008, 0.008, C.char, 4);
    lathe(w, 0, -0.14, 0, [[0.06, 0], [0.06, 0.03]], C.char, 9);
    lathe(w, 0, 0.06, 0, [[0.06, 0], [0.02, 0.07]], C.char, 9);
  });
  place(glow, 0.62, 1.5, 2.3, {}, () => lathe(glow, 0, -0.11, 0, [[0.045, 0], [0.05, 0.08], [0.035, 0.17]], 0xffc56a, 9));
}
