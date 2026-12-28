import { MeshData, MeshWriter, blob, box, createWriter, finishWriter, lathe, mixHex, place, quad, rand, rod, terrain } from './mesh-writer';
import { GREENS, Hill, Land, Spot, bend, drawLand, ease, gapTo, noise, stream } from './land';
import { HERS, HER_SKIN, HIS, HIS_SKIN, Piece, eyelids, plainMan, plainWoman } from './attire';
import {
  C, PersonLook, bush, clothPole, dhara, dog, doko, drystone, farHouse, flatHouse, gagri, goat, gurans, haystack, hearth,
  hen, hillHouse, kettleTripod, leafPlate, madal, marigolds, person, pine, sheep, straw, golGhar,
} from './props';

/** Every place the 3D world can show: three homes, the four learning scenes, the village that holds them, and two people to dress. */
export type SetId =
  | 'home-dhut' | 'home-kham' | 'home-kaike'
  | 'scene-morning' | 'scene-maghe' | 'scene-sorathi' | 'scene-bazaar'
  | 'village' | 'attire';

export const SET_IDS: readonly SetId[] = [
  'home-dhut', 'home-kham', 'home-kaike', 'scene-morning', 'scene-maghe', 'scene-sorathi', 'scene-bazaar', 'village', 'attire',
];

export const isSetId = (value: string): value is SetId => (SET_IDS as readonly string[]).includes(value);

export type Motion = 'breathe' | 'dance' | 'drum' | 'wag' | 'wind' | 'peck' | 'still' | 'model' | 'blink';
export type Vec3 = readonly [number, number, number];

export interface Actor {
  readonly mesh: MeshData;
  readonly at: Vec3;
  readonly turn: number;
  readonly motion: Motion;
  readonly phase: number;
  /** Something that can be taken away and put back: a garment */
  readonly id?: string;
}

export interface View { readonly target: Vec3; readonly width: number; readonly height: number; readonly tilt: number; readonly turn: number }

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
  readonly view: View;
  /** Another view for upright screens, where one is needed */
  readonly tall?: View;
  /** Anchors looked at exactly, and how close: share of the full distance */
  readonly near?: Readonly<Record<string, number>>;
  /** Where fine shadows are needed, and how far they reach as a share of the usual */
  readonly shadow?: { readonly at: Vec3; readonly reach: number };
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
  /** Detail for the figures in this place */
  detail: number;
  solid: MeshWriter;
  glow: MeshWriter;
  water: MeshWriter;
  actors: Actor[];
  anchors: Record<string, Vec3>;
  fires: [number, number, number, number][];
  spouts: [number, number, number, number][];
  shades: [number, number, number, number, number, number][];
}

const start = (seed: number, detail = 1): Build => ({
  detail,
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
  w.detail = b.detail;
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

const FAR_HILLS: readonly Hill[] = [
  [-20, -17, 12, 10, 5.9, 0.3], [20, -20, 13, 11, 9.4, 1.9], [-5, -39, 16, 11, 8.6, 3.4], [34, -38, 17, 13, 12, 0.9],
  [-38, -40, 18, 13, 12, 2.6], [15, -47, 14, 9, 9.5, 4.2], [-22, -52, 15, 8, 10, 1.1],
];

/** Ground, valley and far mountains. The courtyard is swept earth at y = 0 on the shoulder of a hill. */
const lay = (b: Build, land: Land, tufts?: number): void => {
  const w = b.solid;
  const tall = land === 'gandaki' ? 1 : 1.18;
  const height = drawLand(w, b.water, land, {
    hills: FAR_HILLS.map(([x, z, rx, rz, h, p]): Hill => [x, z, rx, rz, h * tall, p]),
    pads: [[0, -0.4, 8.4, 5.5, 0]],
    fields: [[0, 0.75, 0.95, -4.4, -0.6], [1, -0.75, 1.05, -4.4, 2.4], [2, 0.2, 0.9, -4.2, 1.2]],
    tufts,
    shoulder: (x, z) => -5.3 + 5.1 * (1 - ease(0.55, 2.3, Math.hypot(x / 13, (z - 1.2) / 9.5))),
    // The greeting is written over the left of the sky on wide screens
    open: (x, z) => x < -0.38 * (16 - z),
  });
  // Low wall at the courtyard edge
  for (let i = 0; i < 6; i++) {
    const a = -2.2 + i * 0.165;
    place(w, Math.sin(a) * 8.2, 0, -0.4 + Math.cos(a) * 5.3, { ry: a }, () => drystone(w, 1.25, 0.36));
  }
  const kind = land === 'gandaki' ? 'thatch' : 'flat';
  for (const [x, z, r, s] of [[-14.5, -13.5, 0.5, 1.4], [15.2, -15.5, -0.5, 1.4], [19.5, -18.5, -0.2, 1.4], [-5, -32, 0.1, 1.5]] as const) {
    const y = height(x, z) - 0.12;
    place(w, x, y, z, { ry: r, s }, () => place(b.glow, x, y, z, { ry: r, s }, () => farHouse(w, b.glow, kind)));
  }
};

const VIEW: View = { target: [0.35, 1.9, 0.4], width: 9.8, height: 6.4, tilt: 0.125, turn: 0.07 };

const finish = (b: Build, id: SetId, luminary: WorldSet['luminary'], view: View = VIEW, tall?: View): WorldSet => ({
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
  tall,
});

const SUN: WorldSet['luminary'] = { kind: 'sun', at: [4.6, 10.4, -46], size: 1.7 };

/** The family courtyard shared by the three homes and the first scene */
const courtyard = (id: SetId, land: Land): WorldSet => {
  const b = start(land === 'gandaki' ? 11 : land === 'highland' ? 23 : 37);
  lay(b, land);
  const w = b.solid;

  place(w, -2.55, 0, -1.6, { ry: 0.3, s: 0.92 }, () => place(b.glow, -2.55, 0, -1.6, { ry: 0.3, s: 0.92 }, () => {
    if (land === 'gandaki') golGhar(w, b.glow);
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

  // The confluence, in a soft meadow lifted into view between the hills
  const streams = [
    [[-12, -13], [-7, -14.6], [-3, -13.6], [1.2, -16]],
    [[13, -12], [8, -14.2], [5, -13.8], [1.2, -16]],
    [[1.2, -16], [3.4, -20], [1.4, -25], [4, -30], [3.2, -37]],
  ].map((line) => bend(line as unknown as Spot[], 6));
  const edge = (x: number, z: number) => Math.min(...streams.map((line) => gapTo(line, x, z)));
  terrain(w, -17, 19, -39, -8, 48, 42,
    (x, z) => -1.55 + (noise(x * 0.3, z * 0.3) - 0.5) * 0.7 - 0.75 * (1 - ease(0.7, 2.6, edge(x, z))) - 6 * ease(0.62, 1.05, Math.hypot((x - 1) / 17, (z + 23) / 15)),
    (x, z) => {
      const grass = mixHex(GREENS.gandaki[0], GREENS.gandaki[2], ease(0.4, 0.8, noise(x * 0.3 + 5, z * 0.3)));
      return mixHex(mixHex(grass, 0xcdb88f, 1 - ease(0.9, 1.7, edge(x, z))), 0x7f9a9c, ease(-20, -45, z) * 0.4);
    });
  streams.forEach((line, i) => stream(b.water, line, -1.98 + i * 0.004, i === 2 ? 1.25 : 0.95));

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

/** The whole village: a level place for each scene, joined by a stone path. Each home is the one found inside its scene. */
const village = (): WorldSet => {
  const b = start(97, 0.62);
  const w = b.solid;
  const way: Spot[] = [[-1.6, 3.0], [0, 3.3], [1.3, 2.9], [2.3, 2.1], [2.7, 0.4], [2.5, -1.4], [2.9, -3.1], [1.9, -4.5], [0.6, -5.2], [-0.6, -5.9]];
  const height = drawLand(w, b.water, 'gandaki', {
    hills: [[-20, -13, 10, 10, 8.6, 0.3], [20, -17, 11, 11, 8.8, 1.9], [-6, -28, 14, 10, 9.4, 3.4], [32, -34, 16, 12, 12, 0.9], [-34, -34, 17, 13, 12, 2.6], [14, -40, 14, 9, 9.5, 4.2]],
    pads: [[-4.5, 1.7, 3.7, 2.7, 0], [4.7, 2.5, 3.3, 2.3, -0.35], [5.2, -4.4, 3.3, 2.4, 1.05], [-3.4, -6.4, 3.5, 2.3, 1.95]],
    fields: [[0, 1.0, 0.95, -3, 1.6], [1, -0.7, 1, -3, 2.2], [2, 0.3, 1, -3, 2.4]],
    shoulder: (x, z) => {
      const rise = -1.5 + 3.4 * ease(9, -9, z) - 1.6 * ease(4, 15, z);
      return -5.3 + (rise + 5.3) * (1 - ease(0.8, 2.1, Math.hypot(x / 13, (z + 0.5) / 12)));
    },
    path: way,
  });
  const stones = bend(way, 4);
  stones.forEach(([px, pz], i) => {
    const x = px + (rand(w) - 0.5) * 0.22, z = pz + (rand(w) - 0.5) * 0.14;
    lathe(w, x, height(x, z) - 0.06, z, [[0.2, 0], [0.18, 0.1], [0, 0.11]], [C.stone, C.stonePale, C.stoneDark][i % 3], 7);
  });
  const home = (x: number, y: number, z: number, ry: number, s: number, draw: () => void) => {
    place(w, x, y, z, { ry, s }, () => place(b.glow, x, y, z, { ry, s }, draw));
    b.shades.push([x + 0.1, y + 0.02, z + 0.25, 2.9 * s, 2.4 * s, 0.4]);
  };

  w.detail = 0.7;
  // Morning: the round house and the hearth
  home(-5.3, 0, 0.7, 0.35, 0.74, () => golGhar(w, b.glow));
  put(b, -2.7, 0, 2.6, 0, 0.9, (m) => { hearth(m); kettleTripod(m); }, 0.7);
  b.fires.push([-2.7, 0.16, 2.6, 0.9]);
  someone(b, [-2.0, 0, 1.6], -0.3, MOTHER, 'breathe', 0.95);
  someone(b, [-3.4, 0, 3.2], 0.8, ELDER, 'breathe', 0.95);
  put(b, -1.75, 0, 0.1, 0.4, 0.95, (m) => gurans(m, true), 0.7);

  // The haat bazaar
  const stall = (x: number, z: number, turn: number, cloth: number) => put(b, x, -0.35, z, turn, 0.92, (m) => {
    for (const [px, pz] of [[-1.1, 0.55], [1.1, 0.55], [-1.1, -0.55], [1.1, -0.55]]) rod(m, [px, 0, pz], [px, pz > 0 ? 1.7 : 2.05, pz], 0.05, 0.04, C.woodPale, 6);
    box(m, 0, 0, 0.1, 2, 0.6, 0.7, C.woodPale);
    for (let i = 0; i < 10; i++) blob(m, -0.85 + i * 0.19, 0.67, 0.1 + (i % 2) * 0.18, 0.1, 0.09, 0.1, [C.marigold, C.leaf, C.flower][i % 3], 7, 5);
    for (let i = 0; i < 10; i++) {
      const a = -1.35 + 0.27 * i, c = a + 0.27, col = i % 2 ? cloth : C.cream;
      quad(m, [a, 1.6, 0.85], [c, 1.6, 0.85], [c, 2.12, -0.68], [a, 2.12, -0.68], col);
      quad(m, [a, 2.12, -0.68], [c, 2.12, -0.68], [c, 1.6, 0.85], [a, 1.6, 0.85], col);
      quad(m, [a, 1.42, 0.86], [c, 1.42, 0.86], [c, 1.6, 0.85], [a, 1.6, 0.85], col);
    }
  }, 1);
  stall(3.4, 1.7, 0.3, C.ochre);
  stall(5.9, 1.5, -0.25, C.navy);
  someone(b, [4.6, -0.35, 3.1], 0.5, { ...FATHER, seated: false, main: 0x3f5f6b, hands: REST }, 'breathe', 0.95);
  someone(b, [5.7, -0.35, 2.9], -0.7, { ...MOTHER, main: 0x35505c, lower: 0x5a3040, hands: OFFER }, 'breathe', 0.95);
  put(b, 6.8, -0.35, 2.7, 0, 0.9, doko, 0.3);
  act(b, [3.2, -0.35, 3.6], 0.3, 'peck', (m) => goat(m, 0xe9dfce), 0.95);

  // Sorathi: a dancer, a drummer and a fire
  lathe(w, 4.7, 1.05, -3.7, [[1.6, 0], [1.56, 0.03], [0, 0.03]], 0xb98a5d, 36);
  home(6.7, 1.05, -5.5, -0.5, 0.64, () => hillHouse(w, b.glow));
  someone(b, [4.7, 1.08, -3.7], 0.1, { wears: 'gunyu', main: C.crimson, lower: 0x8c1f36, wrap: C.gold, waist: C.gold, hair: C.hair, hat: 'sirbandi', hands: [[-0.52, 1.12, 0.16], [0.46, 1.42, 0.12]] }, 'dance', 1.1);
  someone(b, [3.4, 1.05, -3.2], 0.9, { ...ELDER, hair: C.hair, hands: [[-0.36, 0.86, 0.26], [0.36, 0.86, 0.26]] }, 'drum', 1, (m) => place(m, 0, 0.42, 0.27, {}, () => madal(m)));
  put(b, 5.9, 1.05, -2.9, 0, 0.8, hearth, 0.6);
  b.fires.push([5.9, 1.2, -2.9, 0.8]);

  // Maghe: the feast on its mat
  home(-5.2, 1.95, -7.4, 0.4, 0.66, () => hillHouse(w, b.glow));
  put(b, -2.6, 1.95, -5.6, 0, 0.8, (m) => straw(m, 3, 1.6), 0);
  for (const [x, z, food] of [[-3.3, -5.7, 'batuk'], [-2.6, -5.4, 'tarul'], [-1.9, -5.7, 'sel']] as const) put(b, x, 1.98, z, 0, 1, (m) => leafPlate(m, food), 0);
  someone(b, [-3.5, 1.95, -6.4], 0.3, { ...FATHER, hands: LAP }, 'breathe', 0.95);
  someone(b, [-1.9, 1.95, -6.5], -0.2, { ...MOTHER, seated: true, hands: OFFER }, 'breathe', 0.95);

  // Village edges
  for (const [x, z, k] of [[-9, -1, 1], [9.4, 0.2, 0.9], [0.4, -2.6, 0.8]] as const) put(b, x, height(x, z) - 0.05, z, 0, k, haystack, 0.7);
  for (const [x, z, k] of [[-9.2, 3.8, 1], [0.3, 0.6, 0.9], [9.6, -2.4, 1.05], [-0.2, -8.6, 0.9]] as const) put(b, x, height(x, z) - 0.05, z, x, k, (m) => gurans(m, true), 0.8);
  for (const [x, z, r] of [[-15.5, -9, 0.5], [14.5, -11, -0.4], [-7, -20, 0.1]] as const) {
    const y = height(x, z) - 0.12;
    place(w, x, y, z, { ry: r, s: 1.4 }, () => place(b.glow, x, y, z, { ry: r, s: 1.4 }, () => farHouse(w, b.glow, 'thatch')));
  }
  Object.assign(b.anchors, {
    'scene-morning': [-2.7, 2.75, 1.7], 'scene-maghe': [-2.7, 4.1, -6.2], 'scene-sorathi': [4.6, 3.95, -3.7], 'scene-bazaar': [4.7, 2.75, 1.4],
  } satisfies Record<string, Vec3>);
  return finish(b, 'village', { ...SUN, at: [9, 15, -60], size: 2 },
    { target: [0.6, 1.3, -1.4], width: 18.4, height: 10.4, tilt: 0.33, turn: 0.02 },
    { target: [0.1, 1.0, -3.6], width: 15.8, height: 13, tilt: 0.6, turn: 0 });
};

/** A woman and a man in the courtyard. Every garment is an actor of its own, moving with the person who wears it. */
const attire = (): WorldSet => {
  const b = start(61);
  lay(b, 'gandaki', 130);
  const w = b.solid;
  place(w, -2.7, 0, -2.6, { ry: 0.32, s: 0.92 }, () => place(b.glow, -2.7, 0, -2.6, { ry: 0.32, s: 0.92 }, () => golGhar(w, b.glow, 48)));
  b.shades.push([-2.65, 0.01, -2.1, 3.1, 2.5, 0.45]);
  put(b, 2.7, 0, -1.7, 0.4, 1.15, (m) => gurans(m, true), 0.9);
  put(b, 4.9, 0, -2.4, 0, 0.95, haystack, 0.8);
  for (const [x, z] of [[-1.75, 0.6], [-2.1, 0.95], [2.0, 0.7]]) put(b, x, 0, z, 0, 1, marigolds, 0.22);
  put(b, 1.35, 0, -0.5, 0.3, 1, doko, 0.32);

  const near: Record<string, number> = {};
  const stand = (who: string, x: number, turn: number, base: (m: MeshWriter) => void, skin: number, pieces: readonly Piece[]): void => {
    const at: Vec3 = [x, 0, 2.2], s = 1.15, phase = x;
    const wear = (draw: (m: MeshWriter) => void, motion: Motion, id?: string): void => {
      const m = createWriter(8192, 71 + b.actors.length * 17);
      m.detail = b.detail;
      place(m, 0, 0, 0, { s }, () => draw(m));
      b.actors.push({ mesh: finishWriter(m), at, turn, motion, phase, id });
    };
    wear(base, 'model');
    wear(eyelids(skin), 'blink');
    for (const piece of pieces) {
      wear(piece.draw, 'model', piece.id);
      const [px, py, pz] = piece.look;
      b.anchors[piece.id] = [x + (px * Math.cos(turn) + pz * Math.sin(turn)) * s, py * s, at[2] + (pz * Math.cos(turn) - px * Math.sin(turn)) * s];
      near[piece.id] = piece.near;
    }
    // A little towards the other, who stands at the edge of the picture
    b.anchors[who] = [x - Math.sign(x) * 0.15, 0.97, at[2]];
    near[who] = 1;
    b.shades.push([x, 0.012, at[2], 0.55, 0.46, 0.5]);
  };
  stand('woman', -0.65, 0.12, plainWoman, HER_SKIN, HERS);
  stand('man', 0.65, -0.12, plainMan, HIS_SKIN, HIS);

  return {
    ...finish(b, 'attire', SUN, { target: [0, 0.97, 2.2], width: 1.5, height: 2.25, tilt: 0.06, turn: 0 }),
    near,
    shadow: { at: [0, 0.8, 2.2], reach: 0.27 },
  };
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
    case 'village':
      return village();
    case 'attire':
      return attire();
  }
}
