import { MeshData, MeshWriter, blob, box, createWriter, finishWriter, lathe, place, quad, rand, rod, slab } from './mesh-writer';
import {
  C, PersonLook, bush, clothPole, dhara, dog, doko, drystone, farHouse, flatHouse, gagri, goat, gurans, haystack, hearth,
  hen, hillHouse, kettleTripod, leafPlate, madal, marigolds, person, pine, range, sheep, straw, terraces,
} from './props';

/** Every place the 3D world can show: three homes and the four learning scenes. */
export type SetId =
  | 'home-dhut' | 'home-kham' | 'home-kaike'
  | 'scene-morning' | 'scene-maghe' | 'scene-sorathi' | 'scene-bazaar';

export const SET_IDS: readonly SetId[] = [
  'home-dhut', 'home-kham', 'home-kaike', 'scene-morning', 'scene-maghe', 'scene-sorathi', 'scene-bazaar',
];

export const isSetId = (value: string): value is SetId => (SET_IDS as readonly string[]).includes(value);

export type Motion = 'breathe' | 'dance' | 'drum' | 'wag' | 'wind' | 'peck' | 'still';
export type Vec3 = readonly [number, number, number];

export interface Actor {
  readonly mesh: MeshData;
  readonly at: Vec3;
  readonly turn: number;
  readonly motion: Motion;
  readonly phase: number;
}

export interface WorldSet {
  readonly id: SetId;
  readonly solid: MeshData;
  /** Unlit faces that shine after dark: lamplit windows */
  readonly glow: MeshData;
  /** River and pools, drawn with a reflective material */
  readonly water: MeshData;
  readonly actors: readonly Actor[];
  /** Named points the interface pins its buttons to */
  readonly anchors: Readonly<Record<string, Vec3>>;
  /** [x, y, z, size] */
  readonly fires: readonly (readonly [number, number, number, number])[];
  /** Falling water: top x, y, z and drop */
  readonly spouts: readonly (readonly [number, number, number, number])[];
  /** Soft ground shadows: x, y, z, radius x, radius z, strength */
  readonly shades: readonly (readonly [number, number, number, number, number, number])[];
  readonly luminary: { readonly kind: 'sun' | 'moon'; readonly at: Vec3; readonly size: number };
  readonly view: { readonly target: Vec3; readonly width: number; readonly height: number; readonly tilt: number; readonly turn: number };
}

/* ------------------------------------------------------------------ */
/* Looks                                                               */
/* ------------------------------------------------------------------ */

const REST: PersonLook['hands'] = [[-0.15, 0.8, 0.2], [0.15, 0.8, 0.2]];
const LAP: PersonLook['hands'] = [[-0.16, 0.74, 0.24], [0.16, 0.74, 0.24]];
const NAMASTE: PersonLook['hands'] = [[-0.022, 0.99, 0.23], [0.022, 0.99, 0.23]];
const OFFER: PersonLook['hands'] = [[-0.1, 0.9, 0.33], [0.1, 0.9, 0.33]];
const BLESS: PersonLook['hands'] = [[-0.16, 0.76, 0.24], [0.27, 1.16, 0.3]];

const MOTHER: PersonLook = { wears: 'gunyu', main: C.maroon, lower: C.navy, wrap: C.crimson, waist: C.sash, hair: C.hair, hands: NAMASTE };
const ELDER: PersonLook = { wears: 'bhoto', main: C.cream, lower: 0xd9cdb8, wrap: 0xfaf5ea, waist: 0x7a4a32, hair: C.grey, hat: 'topi', seated: true, skin: C.skinWarm, hands: LAP };
const FATHER: PersonLook = { wears: 'bhoto', main: 0x4f5a52, lower: 0xe5dbc8, wrap: C.cream, waist: 0x9c4a2f, hair: C.hair, hat: 'topi', seated: true, hands: LAP };

/* ------------------------------------------------------------------ */
/* Builder                                                             */
/* ------------------------------------------------------------------ */

interface Build {
  solid: MeshWriter;
  glow: MeshWriter;
  water: MeshWriter;
  actors: Actor[];
  anchors: Record<string, Vec3>;
  fires: [number, number, number, number][];
  spouts: [number, number, number, number][];
  shades: [number, number, number, number, number, number][];
}

const start = (seed: number): Build => ({
  solid: createWriter(120_000, seed),
  glow: createWriter(1024, seed + 1),
  water: createWriter(1024, seed + 2),
  actors: [],
  anchors: {},
  fires: [],
  spouts: [],
  shades: [],
});

const act = (b: Build, at: Vec3, turn: number, motion: Motion, draw: (w: MeshWriter) => void, scale = 1): void => {
  const w = createWriter(4096, 31 + b.actors.length * 17);
  place(w, 0, 0, 0, { s: scale }, () => draw(w));
  b.actors.push({ mesh: finishWriter(w), at, turn, motion, phase: b.actors.length * 1.37 });
};

const someone = (b: Build, at: Vec3, turn: number, look: PersonLook, motion: Motion = 'breathe', scale = 1, extra?: (w: MeshWriter) => void): void => {
  act(b, at, turn, motion, (w) => {
    person(w, look);
    extra?.(w);
  }, scale);
  const r = (look.seated ? 0.62 : 0.46) * scale;
  b.shades.push([at[0], at[1] + 0.012, at[2], r, r * 0.8, 0.42]);
};

const put = (b: Build, x: number, y: number, z: number, turn: number, s: number, draw: (w: MeshWriter) => void, shade = 0): void => {
  place(b.solid, x, y, z, { ry: turn, s }, () => draw(b.solid));
  if (shade > 0) b.shades.push([x, y + 0.012, z, shade, shade * 0.85, 0.4]);
};

const PADDY = [0x8fb15c, 0x7da455, 0xa3bd66, 0x6d9750, 0xb9c26c];
const FALLOW = [0xb79a6a, 0xa98d5f, 0xc4aa78, 0x9c9a62];
const BUCKWHEAT = [0xcf8f8a, 0xb6786f, 0xc7a27a, 0xb58f64, 0xd3a59c];

type Land = 'gandaki' | 'highland' | 'tichurong';

/** Ground, valley and far mountains. The courtyard is a flat terrace at y = 0. */
const lay = (b: Build, land: Land): void => {
  const w = b.solid;
  const ground = land === 'tichurong' ? 0xc4a37c : land === 'highland' ? 0xbd976b : 0xcaa072;
  const side = land === 'tichurong' ? 0xa98c6c : 0xb08457;
  const crops = land === 'gandaki' ? PADDY : land === 'highland' ? [...PADDY.slice(1, 4), ...FALLOW.slice(0, 2)] : BUCKWHEAT;
  const bank = land === 'tichurong' ? 0xb0977a : 0xa99461;

  slab(w, 0, -0.4, 8.6, 5.6, -0.55, 0, ground, side, 1.2, 64, 0.06);
  slab(w, 0.4, 0.7, 11, 7.2, -1.15, -0.5, crops[0], bank, 2.4, 64, 0.07);
  slab(w, -0.4, 1.8, 13.8, 9, -1.85, -1.1, crops[1], bank, 0.4, 64, 0.07);
  slab(w, 0.6, 2.6, 17.5, 11.5, -5.3, -1.8, crops[2], bank, 3.1, 64, 0.07);
  slab(w, 0, -26, 74, 52, -9, -5.2, land === 'tichurong' ? 0xb89a76 : 0x86a566, bank, 0.7, 60, 0.04);

  // Crop rows on the first terraces below the courtyard
  const sprout = land === 'tichurong' ? 0xc97f86 : 0x6f9a48;
  for (let i = 0; i < 420; i++) {
    const low = i % 2;
    const a = -1.35 + ((i >> 1) / 210) * 2.7, row = 0.35 + (Math.floor(rand(w) * 3) / 3) * 0.6;
    const [cx, cz, rx, rz, y] = low ? [-0.4, 1.8, 12.4, 8.1, -1.1] : [0.4, 0.7, 9.8, 6.4, -0.5];
    const x = cx + Math.sin(a) * (rx - 0.9 + row * 1.7), z = cz + Math.cos(a) * (rz - 0.75 + row * 1.35);
    lathe(w, x, y, z, [[0.045, 0], [0.09, 0.14], [0, 0.32]], sprout, 5);
  }

  // Low wall at the courtyard edge
  for (let i = 0; i < 9; i++) {
    const a = -2.2 + i * 0.165;
    if (i > 5) continue;
    place(w, Math.sin(a) * 8.2, 0, -0.4 + Math.cos(a) * 5.3, { ry: a }, () => drystone(w, 1.25, 0.36));
  }

  const step = land === 'gandaki' ? 0.62 : 0.8;
  const hill = (cx: number, cz: number, rx: number, rz: number, levels: number, phase: number) =>
    terraces(w, cx, cz, -5.2, rx, rz, levels, step, crops, bank, phase);
  if (land === 'gandaki') {
    hill(-21, -19, 13, 10, 13, 0.3);
    hill(20, -22, 14, 11, 15, 1.9);
    hill(-6, -38, 17, 11, 13, 3.4);
    hill(33, -40, 18, 12, 18, 0.9);
    hill(-37, -42, 18, 12, 18, 2.6);
    range(w, -62, -75, 75, -5, 19, 0.5, 0x8f9ab8, 0x7d8aa6, 0.9);
  } else if (land === 'highland') {
    hill(-20, -18, 13, 10, 15, 0.8);
    hill(21, -21, 13, 11, 17, 2.2);
    hill(4, -42, 19, 11, 12, 1.1);
    range(w, -52, -70, 70, -5, 23, 0.46, 0x8a94ad, 0x6f8580, 2.1);
  } else {
    hill(-20, -19, 13, 10, 13, 1.4);
    hill(21, -21, 14, 11, 15, 0.2);
    range(w, -36, -66, 66, -5, 12, 1.4, 0xb59372, 0xa07f60, 0.2);
    range(w, -62, -80, 80, -5, 23, 0.5, 0xa9a0a4, 0xa08468, 1.6);
  }

  // River far below, curling out of the valley
  const path: [number, number][] = [[-15, -8], [-8, -13], [1, -15], [5, -21], [1, -29], [8, -36], [14, -48]];
  for (let i = 0; i < path.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      const p = (t: number): [number, number] => {
        const a = path[Math.max(0, i - 1)], q = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)];
        const f = (n: 0 | 1) => 0.5 * (2 * q[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * q[n] + 4 * c[n] - d[n]) * t * t + (3 * q[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
        return [f(0), f(1)];
      };
      const [x0, z0] = p(k / 6), [x1, z1] = p((k + 1) / 6);
      const len = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / len) * 1.5, nz = ((x1 - x0) / len) * 1.5;
      quad(b.water, [x0 - nx, -5.14, z0 - nz], [x0 + nx, -5.14, z0 + nz], [x1 + nx, -5.14, z1 + nz], [x1 - nx, -5.14, z1 - nz], C.water);
    }
  }

  // Neighbours and trees
  const kind = land === 'gandaki' ? 'thatch' : 'flat';
  for (const [x, y, z, r, s] of [[-15.5, -0.82, -15, 0.5, 1.5], [-18.5, 0.45, -18.6, 0.2, 1.4], [15.5, -0.82, -17, -0.5, 1.5], [18.6, 0.42, -20.5, -0.2, 1.5], [-5, -1.4, -31, 0.1, 1.5]] as const)
    place(w, x, land === 'gandaki' ? y : y - 0.2, z, { ry: r, s }, () => place(b.glow, x, land === 'gandaki' ? y : y - 0.2, z, { ry: r, s }, () => farHouse(w, b.glow, kind)));
  const trees = land === 'gandaki' ? 26 : land === 'highland' ? 40 : 7;
  for (let i = 0; i < trees; i++) {
    const side = rand(w) > 0.5 ? 1 : -1;
    const x = side * (8.5 + rand(w) * 8), z = -5 - rand(w) * 8;
    const s = 0.7 + rand(w) * 0.8;
    place(w, x, -5.1 + (land === 'gandaki' ? 1.1 : 1), z, { ry: rand(w) * 6, s: s * 1.5 }, () =>
      land === 'gandaki' && rand(w) > 0.35 ? bush(w, 0.8, rand(w) > 0.5 ? C.leaf : C.leafDark) : land === 'tichurong' ? bush(w, 0.5, 0x7c8a58) : pine(w, 2.6)
    );
  }
};

const VIEW: WorldSet['view'] = { target: [0.35, 1.9, 0.4], width: 9.8, height: 6.4, tilt: 0.125, turn: 0.07 };

const finish = (b: Build, id: SetId, luminary: WorldSet['luminary'], view: WorldSet['view'] = VIEW): WorldSet => ({
  id,
  solid: finishWriter(b.solid),
  glow: finishWriter(b.glow),
  water: finishWriter(b.water),
  actors: b.actors,
  anchors: b.anchors,
  fires: b.fires,
  spouts: b.spouts,
  shades: b.shades,
  luminary,
  view,
});

const SUN: WorldSet['luminary'] = { kind: 'sun', at: [4.6, 10.4, -46], size: 1.7 };

/** The family courtyard shared by the three homes and the first scene */
const courtyard = (id: SetId, land: Land): WorldSet => {
  const b = start(land === 'gandaki' ? 11 : land === 'highland' ? 23 : 37);
  lay(b, land);
  const w = b.solid;

  place(w, -2.55, 0, -1.6, { ry: 0.3, s: 0.92 }, () => place(b.glow, -2.55, 0, -1.6, { ry: 0.3, s: 0.92 }, () => {
    if (land === 'gandaki') hillHouse(w, b.glow);
    else flatHouse(w, b.glow, land === 'highland' ? 'kham' : 'kaike');
  }));
  b.shades.push([-2.5, 0.01, -1.1, 3.1, 2.5, 0.45]);

  put(b, 0.35, 0, 1.75, 0.2, 1, (m) => { hearth(m); kettleTripod(m); }, 0.85);
  b.fires.push([0.35, 0.16, 1.75, 1]);

  put(b, 3.75, 0, 0.55, -0.42, 1, dhara, 1.2);
  b.spouts.push([4.0, 0.93, 1.05, 0.76]);
  put(b, 3.45, 0, 1.75, 0.4, 1, (m) => gagri(m), 0.28);
  put(b, 3.05, 0, 1.95, 0.4, 0.85, (m) => gagri(m, C.clay), 0.24);

  if (land === 'gandaki') {
    put(b, 2.5, 0, -1.9, 0.4, 1.2, (m) => gurans(m, true), 0.9);
    put(b, 5.2, 0, -2.1, 0, 0.95, haystack, 0.8);
    for (const [x, z] of [[-0.75, 0.75], [-4.4, 1.7], [-4.0, 1.95]]) put(b, x, 0, z, 0, 1, marigolds, 0.22);
    put(b, 6.1, 0, 0.2, 0, 0.7, (m) => bush(m, 0.7, C.leaf), 0.6);
  } else if (land === 'highland') {
    put(b, 2.7, 0, -2.2, 0, 1.15, (m) => pine(m, 3), 0.7);
    put(b, 4.4, 0, -2.7, 0, 0.95, (m) => pine(m, 3), 0.6);
    put(b, 5.6, 0, -1.2, 0.4, 0.8, (m) => gurans(m, true), 0.7);
    for (const [x, z, t] of [[-3.5, 2.1, 0.5], [-4.2, 1.5, 0.9], [-3.0, 2.85, 0.1]] as const) {
      act(b, [x, 0, z], t, 'peck', sheep, 0.95);
      b.shades.push([x, 0.012, z, 0.45, 0.3, 0.4]);
    }
  } else {
    put(b, 2.4, 0, -2.0, 0, 1, (m) => { drystone(m, 2.2, 0.8); }, 0);
    for (let i = 0; i < 3; i++) {
      act(b, [1.55 + i * 0.75, 0, -2.45 + i * 0.12], 0.25, 'wind', (m) => clothPole(m, 4.1 - i * 0.35, [0xf2ece0, C.crimson, 0xf2ece0][i]));
    }
    put(b, 5.5, 0, -1.2, 0, 0.8, (m) => bush(m, 0.6, 0x86915d), 0.5);
    act(b, [-3.6, 0, 2.0], 0.5, 'peck', (m) => goat(m, 0x4c3b31), 0.95);
    b.shades.push([-3.6, 0.012, 2.0, 0.5, 0.32, 0.4]);
  }

  put(b, -0.95, 0.0, 0.35, 0.3, 1, doko, 0.32);
  act(b, [-1.55, 0, 2.5], 0.5, 'peck', (m) => hen(m, 0xb0552f));
  act(b, [-2.2, 0, 2.95], 2.4, 'peck', (m) => hen(m, 0xe6d8bd));
  b.shades.push([-1.55, 0.012, 2.5, 0.16, 0.12, 0.4], [-2.2, 0.012, 2.95, 0.16, 0.12, 0.4]);

  const cloth = land === 'gandaki' ? {} : land === 'highland' ? { main: 0x5c2f3c, lower: 0x3b3a4c, wrap: 0x8e2a34 } : { main: 0x51402f, lower: 0x43303a, wrap: 0x7d2b2b, waist: 0xb48a4a };
  someone(b, [1.95, 0, 0.65], -0.18, { ...MOTHER, ...cloth });
  const man = id === 'scene-morning' ? ELDER : land === 'tichurong' ? { ...FATHER, main: 0x6b3b33, wrap: null, hat: 'wool' as const } : FATHER;
  put(b, 1.42, 0, 2.05, 0, 1, (m) => box(m, 0, 0, 0, 0.8, 0.05, 0.66, 0xcfab67), 0);
  someone(b, [1.42, 0.05, 2.05], -0.85, man);

  Object.assign(b.anchors, {
    mother: [1.95, 1.98, 0.75], father: [1.5, 0.3, 2.6], fire: [0.3, 0.12, 2.35], water: [3.98, 0.75, 1.2],
    house: [-2.2, 1.55, 0.1], mountain: [1.5, 5.2, -62], sun: SUN.at,
  } satisfies Record<string, Vec3>);
  if (land === 'highland') b.anchors.mountain = [0.5, 6.4, -56];
  if (land === 'tichurong') b.anchors.mountain = [0.5, 6.6, -66];
  return finish(b, id, SUN);
};

const maghe = (): WorldSet => {
  const b = start(51);
  lay(b, 'gandaki');
  const w = b.solid;
  place(w, -4.6, 0, -2.6, { ry: 0.42, s: 0.95 }, () => place(b.glow, -4.6, 0, -2.6, { ry: 0.42, s: 0.95 }, () => hillHouse(w, b.glow)));
  b.shades.push([-4.4, 0.01, -2.3, 2.9, 2.3, 0.45]);

  put(b, 0, 0, 1.55, 0, 1, (m) => straw(m, 3.5, 1.9), 0);
  const plates = [[-0.9, 1.5, 'batuk'], [-0.25, 1.15, 'tarul'], [0.3, 1.75, 'sel'], [0.95, 1.4, 'batuk'], [-0.35, 1.95, 'sel']] as const;
  for (const [x, z, food] of plates) put(b, x, 0.04, z, 0, 1.15, (m) => leafPlate(m, food), 0);
  put(b, 0.35, 0.04, 1.15, 0, 0.62, (m) => gagri(m), 0);

  someone(b, [-2.25, 0, 1.35], 0.75, { ...FATHER, hands: BLESS });
  someone(b, [-0.95, 0.03, 0.55], 0.3, { ...FATHER, main: 0x365a72, lower: 0x4a4038, wrap: null, waist: 0x365a72, hat: null, hands: LAP }, 'breathe', 0.86);
  someone(b, [0.95, 0.03, 0.45], -0.2, { ...MOTHER, seated: true, hands: OFFER });
  someone(b, [2.45, 0, 1.15], -0.55, { ...MOTHER, main: 0x8c2a35, lower: 0x3a5b4c, hands: OFFER }, 'breathe', 0.98, (m) =>
    place(m, 0, 0.84, 0.4, { s: 0.62 }, () => {
      doko(m);
      blob(m, 0, 0.52, 0, 0.23, 0.09, 0.23, C.cream, 10, 6);
      for (let i = 0; i < 5; i++) blob(m, Math.sin(i * 1.3) * 0.13, 0.6, Math.cos(i * 1.3) * 0.13, 0.05, 0.05, 0.05, i % 2 ? C.marigold : C.flower, 6, 4);
    })
  );

  put(b, 3.35, 0, 2.5, 0.2, 0.9, hearth, 0.75);
  b.fires.push([3.35, 0.14, 2.5, 0.95]);
  put(b, 4.3, 0, -1.9, 0.5, 1.15, (m) => gurans(m, false), 0.9);
  for (const [x, z] of [[-3.1, 2.5], [-2.75, 2.85], [2.2, 2.75]]) put(b, x, 0, z, 0, 1, marigolds, 0.22);

  // The confluence, on a meadow lifted into view between the hills
  slab(w, 1, -23, 15, 14, -5.3, -1.95, PADDY[0], 0xa99461, 0.6, 48, 0.05);
  const river = b.water;
  for (const [x0, z0, x1, z1, wide] of [[-11, -13, 1.5, -15, 0.9], [13, -12, 1.5, -15, 0.8], [1.5, -14.4, 3.2, -36, 1.2]] as const) {
    const len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * wide, nz = ((x1 - x0) / len) * wide;
    const p: [Vec3, Vec3, Vec3, Vec3] = [[x0 - nx, -1.88, z0 - nz], [x0 + nx, -1.88, z0 + nz], [x1 + nx, -1.88, z1 + nz], [x1 - nx, -1.88, z1 - nz]];
    quad(river, ...p, C.water);
    quad(river, p[3], p[2], p[1], p[0], C.water);
  }

  Object.assign(b.anchors, {
    moon: [-4.2, 8.6, -46], river: [3, -1.8, -27], feast: [0.1, 0.18, 1.6],
    sister: [2.45, 1.05, 1.3], brother: [-0.95, 0.66, 0.68], father: [-2.2, 0.72, 1.45],
  } satisfies Record<string, Vec3>);
  return finish(b, 'scene-maghe', { kind: 'moon', at: [-4.2, 8.6, -46], size: 1.4 }, { ...VIEW, target: [0.1, 1.7, 0.5], width: 8.8, tilt: 0.17, turn: 0.02 });
};

const sorathi = (): WorldSet => {
  const b = start(67);
  lay(b, 'gandaki');
  const w = b.solid;
  place(w, -4.9, 0, -3.0, { ry: 0.4 }, () => place(b.glow, -4.9, 0, -3.0, { ry: 0.4 }, () => hillHouse(w, b.glow)));
  place(w, 5.4, 0, -3.4, { ry: -0.45, s: 0.95 }, () => place(b.glow, 5.4, 0, -3.4, { ry: -0.45, s: 0.95 }, () => hillHouse(w, b.glow)));

  // Dancing ground
  lathe(w, 0, 0, 0.9, [[2.3, 0], [2.26, 0.03], [0, 0.03]], 0xb98a5d, 40);
  const DANCE: PersonLook = {
    wears: 'gunyu', main: C.crimson, lower: 0x8c1f36, wrap: C.gold, waist: C.gold, hair: C.hair, hat: 'sirbandi',
    hands: [[-0.52, 1.12, 0.16], [0.46, 1.42, 0.12]],
  };
  someone(b, [0, 0.03, 0.8], 0.05, DANCE, 'dance', 1.22);

  someone(b, [-1.95, 0, 1.75], 0.85, { ...ELDER, hair: C.hair, main: 0xe9dfcc, hands: [[-0.36, 0.86, 0.26], [0.36, 0.86, 0.26]] }, 'drum', 1.05, (m) =>
    place(m, 0, 0.42, 0.27, {}, () => madal(m))
  );

  // The village, in a half circle behind the dancer
  const crowd: [number, number, number, boolean][] = [[-2.85, -0.35, 0.75, true], [-2.0, -1.0, 0.5, false], [-1.1, -1.45, 0.25, true], [0.95, -1.5, -0.2, false], [1.8, -1.1, -0.45, true]];
  crowd.forEach(([x, z, turn, woman], i) =>
    someone(b, [x, 0, z], turn, woman
      ? { ...MOTHER, main: [0x6d2f3c, 0x35505c, 0x7b4a2c][i % 3], lower: [0x34344a, 0x54333a, 0x2f4a43][i % 3], hands: NAMASTE }
      : { ...FATHER, seated: false, main: [0x51604f, 0x3d5a70][i % 2], hands: REST }, 'breathe', 0.96)
  );
  someone(b, [2.75, 0, 1.0], -0.85, { ...MOTHER, hair: 0xcfc8bd, main: 0x4a2f3c, seated: true, skin: C.skinWarm, hands: LAP }, 'breathe', 1.02);

  put(b, 1.35, 0, 2.55, 0, 1.05, hearth, 0.85);
  b.fires.push([1.35, 0.16, 2.55, 1.35]);

  Object.assign(b.anchors, {
    night: [1.4, 9.6, -46], dancer: [0, 0.75, 1.05], head: [0, 1.82, 0.95], ear: [2.68, 1.02, 1.12],
    hands: [-1.8, 0.62, 2.02], eyes: [-1.55, 1.5, -1.05],
  } satisfies Record<string, Vec3>);
  return finish(b, 'scene-sorathi', { kind: 'moon', at: [4.6, 10, -46], size: 1.3 }, { ...VIEW, target: [0, 1.75, 0.6], width: 8.2, tilt: 0.14, turn: 0 });
};

const bazaar = (): WorldSet => {
  const b = start(83);
  lay(b, 'gandaki');
  const w = b.solid;
  const stall = (x: number, z: number, turn: number, cloth: number, s = 1) =>
    put(b, x, 0, z, turn, s, (m) => {
      for (const [px, pz] of [[-1.15, 0.6], [1.15, 0.6], [-1.15, -0.6], [1.15, -0.6]]) rod(m, [px, 0, pz], [px, pz > 0 ? 1.95 : 2.35, pz], 0.05, 0.04, C.woodPale, 6);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = -1.4 + (2.8 * i) / n, c = -1.4 + (2.8 * (i + 1)) / n;
        const colour = i % 2 ? cloth : C.cream;
        quad(m, [a, 1.86, 0.92], [c, 1.86, 0.92], [c, 2.42, -0.72], [a, 2.42, -0.72], colour);
        quad(m, [a, 2.42, -0.72], [c, 2.42, -0.72], [c, 1.86, 0.92], [a, 1.86, 0.92], colour);
        quad(m, [a, 1.64, 0.93], [c, 1.64, 0.93], [c, 1.86, 0.92], [a, 1.86, 0.92], colour);
      }
    }, 1.2);

  stall(0.35, -0.35, 0, C.ochre, 1.26);
  stall(-4.7, -2.4, 0.4, 0x3f6b5a, 0.95);
  stall(5.0, -2.6, -0.42, C.navy, 0.95);
  put(b, -4.7, 0, -2.1, 0.4, 0.95, (m) => { box(m, 0, 0, 0.2, 2, 0.6, 0.7, C.woodPale); for (let i = 0; i < 9; i++) blob(m, -0.8 + i * 0.2, 0.68, 0.2 + (i % 2) * 0.16, 0.1, 0.09, 0.1, i % 3 ? C.marigold : C.leaf, 7, 5); });
  put(b, 5.0, 0, -2.3, -0.42, 0.95, (m) => { box(m, 0, 0, 0.2, 2, 0.6, 0.7, C.woodPale); for (let i = 0; i < 4; i++) place(m, -0.7 + i * 0.46, 0.6, 0.2, { s: 0.75 }, () => gagri(m, i % 2 ? C.clay : C.brass)); });

  // Dhan Maya's goods on a low table and a ground cloth
  put(b, 0.35, 0, 0.55, 0, 1, (m) => {
    box(m, 0, 0.42, 0, 2.5, 0.08, 0.72, C.woodPale);
    for (const x of [-1.1, 1.1]) box(m, x, 0, 0, 0.1, 0.42, 0.6, C.wood);
    for (let i = 0; i < 3; i++) lathe(m, -0.98 + i * 0.3, 0.5, 0.05 - (i % 2) * 0.12, [[0.09, 0], [0.13, 0.06], [0.13, 0.2], [0.075, 0.28], [0.09, 0.31]], (_t, up) => (up > 0.8 ? C.wood : 0xd98c22), 14);
    for (let i = 0; i < 5; i++) box(m, 0.72, 0.5 + i * 0.075, 0, 0.62, 0.068, 0.46, [C.crimson, 0xb5303b, 0x8f1f2c][i % 3], 0.98);
    quad(m, [0.42, 0.5, 0.37], [1.02, 0.5, 0.37], [1.02, 0.86, 0.24], [0.42, 0.86, 0.24], C.crimson);
    quad(m, [0.42, 0.1, 0.375], [1.02, 0.1, 0.375], [1.02, 0.5, 0.37], [0.42, 0.5, 0.37], 0xb5303b);
    quad(m, [0.42, 0.06, 0.376], [1.02, 0.06, 0.376], [1.02, 0.16, 0.377], [0.42, 0.16, 0.377], C.gold);
  }, 1.3);
  put(b, 0.5, 0, 1.85, 0.06, 1, (m) => {
    box(m, 0, 0, 0, 1.15, 0.025, 0.75, C.navy);
    for (let i = 0; i < 9; i++) lathe(m, -0.22 + (i % 3) * 0.2, 0.025, -0.17 + Math.floor(i / 3) * 0.17, [[0.062, 0], [0.062, 0.018 + (i % 4) * 0.018], [0, 0.02 + (i % 4) * 0.018]], i % 2 ? C.gold : 0xc9c4ba, 12);
  }, 0);

  someone(b, [0.35, 0, -0.15], 0, { ...MOTHER, main: 0x35505c, lower: 0x5a3040, hands: OFFER }, 'breathe', 1.04);
  someone(b, [-4.4, 0, -2.75], 0.4, { ...FATHER, seated: false, hands: REST }, 'breathe', 1);
  someone(b, [4.75, 0, -2.95], -0.42, { ...MOTHER, hair: 0xb9b2a8, hands: REST }, 'breathe', 1);
  someone(b, [-1.75, 0, 0.1], 1.7, { ...FATHER, seated: false, main: 0x3f5f6b, hands: REST }, 'breathe', 1.02);

  rod(w, [-3.35, 0, 1.55], [-3.35, 0.75, 1.55], 0.05, 0.045, C.wood);
  rod(w, [-3.35, 0.6, 1.55], [-2.62, 0.72, 1.62], 0.012, 0.012, 0xd8c69c, 4);
  act(b, [-2.95, 0, 1.6], 0.35, 'peck', (m) => goat(m, 0xe9dfce), 1.12);
  b.shades.push([-2.95, 0.012, 1.6, 0.58, 0.36, 0.42]);
  act(b, [2.7, 0, 2.2], Math.PI - 0.5, 'wag', dog, 1.25);
  b.shades.push([2.7, 0.012, 2.2, 0.42, 0.26, 0.42]);
  put(b, 3.4, 0, 0.6, 0.2, 1.1, doko, 0.4);
  put(b, 3.9, 0, 0.95, 0.2, 0.9, doko, 0.34);

  Object.assign(b.anchors, {
    seller: [0.35, 1.2, 0.05], honey: [-0.35, 0.68, 0.75], cloth: [1.07, 0.5, 0.98], goat: [-2.8, 0.72, 1.7],
    coin: [0.5, 0.08, 1.95], dog: [2.55, 0.52, 2.3],
  } satisfies Record<string, Vec3>);
  return finish(b, 'scene-bazaar', { ...SUN, at: [4.6, 9, -46], size: 1.5 }, { ...VIEW, target: [0.1, 1.45, 0.8], width: 8, tilt: 0.17, turn: 0.04 });
};

export function buildSet(id: SetId): WorldSet {
  switch (id) {
    case 'home-dhut':
    case 'scene-morning':
      return courtyard(id, 'gandaki');
    case 'home-kham':
      return courtyard(id, 'highland');
    case 'home-kaike':
      return courtyard(id, 'tichurong');
    case 'scene-maghe':
      return maghe();
    case 'scene-sorathi':
      return sorathi();
    case 'scene-bazaar':
      return bazaar();
  }
}
