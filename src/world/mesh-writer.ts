import { toLinear } from './daylight';

/**
 * Writes low-poly geometry straight into flat buffers (SoA): positions, normals, colours. Every static
 * prop of a set goes into one writer, so a whole village is a single draw call. Build-time only.
 */
export interface MeshWriter {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  count: number;
  /** Current 3×4 transform, row major */
  m: Float64Array;
  /** Uniform scale carried by `m`, used to keep normals unit length */
  readonly stack: Float64Array[];
  /** Random state for hand-made colour variation */
  seed: number;
  /** ± brightness variation applied per face */
  grain: number;
  /** How finely round shapes are cut: 1 up close, less for things that are small in the picture */
  detail: number;
}

export interface MeshData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
  readonly count: number;
}

/** Colour of a face given its angle around a round body (0–1, 0 = front) and height (0–1) */
export type Paint = number | ((turn: number, up: number) => number);

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

export function createWriter(capacity = 4096, seed = 7): MeshWriter {
  return {
    positions: new Float32Array(capacity * 3),
    normals: new Float32Array(capacity * 3),
    colors: new Float32Array(capacity * 3),
    count: 0,
    m: Float64Array.from(IDENTITY),
    stack: [],
    seed,
    grain: 0.05,
    detail: 1,
  };
}

export function finishWriter(w: MeshWriter): MeshData {
  const n = w.count * 3;
  return {
    positions: w.positions.slice(0, n),
    normals: w.normals.slice(0, n),
    colors: w.colors.slice(0, n),
    count: w.count,
  };
}

/** Deterministic 0–1 random (mulberry32), so a village looks the same on every visit. */
export function rand(w: { seed: number }): number {
  w.seed = (w.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(w.seed ^ (w.seed >>> 15), 1 | w.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function grow(w: MeshWriter, extra: number): void {
  const need = (w.count + extra) * 3;
  if (need <= w.positions.length) return;
  let size = w.positions.length;
  while (size < need) size *= 2;
  for (const key of ['positions', 'normals', 'colors'] as const) {
    const next = new Float32Array(size);
    next.set(w[key]);
    w[key] = next;
  }
}

export interface Pose {
  readonly ry?: number;
  readonly rx?: number;
  readonly rz?: number;
  readonly s?: number;
}

/** Draws `fn` moved to (x, y, z), turned and uniformly scaled relative to the current transform. */
export function place(w: MeshWriter, x: number, y: number, z: number, pose: Pose, fn: () => void): void {
  const { ry = 0, rx = 0, rz = 0, s = 1 } = pose;
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  // Ry · Rx · Rz
  const r = [
    (cy * cz + sy * sx * sz) * s, (-cy * sz + sy * sx * cz) * s, sy * cx * s,
    cx * sz * s, cx * cz * s, -sx * s,
    (-sy * cz + cy * sx * sz) * s, (sy * sz + cy * sx * cz) * s, cy * cx * s,
  ];
  const a = w.m;
  const next = new Float64Array(12);
  for (let row = 0; row < 3; row++) {
    const o = row * 4;
    for (let col = 0; col < 3; col++) {
      next[o + col] = a[o] * r[col] + a[o + 1] * r[col + 3] + a[o + 2] * r[col + 6];
    }
    next[o + 3] = a[o] * x + a[o + 1] * y + a[o + 2] * z + a[o + 3];
  }
  w.stack.push(a);
  w.m = next;
  fn();
  w.m = w.stack.pop()!;
}

/** Where a local point ends up in the set, for anchors attached to placed props. */
export function worldPoint(w: MeshWriter, x: number, y: number, z: number): [number, number, number] {
  const m = w.m;
  return [
    m[0] * x + m[1] * y + m[2] * z + m[3],
    m[4] * x + m[5] * y + m[6] * z + m[7],
    m[8] * x + m[9] * y + m[10] * z + m[11],
  ];
}

/** Segments left after `detail`; shapes already simpler than `least` are kept as they are */
const cut = (w: MeshWriter, segments: number, least: number): number =>
  Math.min(segments, Math.max(least, Math.round(segments * w.detail)));

const shade = new Float64Array(3);
function setShade(w: MeshWriter, hex: number): void {
  const k = 1 + (rand(w) - 0.5) * 2 * w.grain;
  shade[0] = toLinear((hex >> 16) & 255) * k;
  shade[1] = toLinear((hex >> 8) & 255) * k;
  shade[2] = toLinear(hex & 255) * k;
}

function vertex(w: MeshWriter, x: number, y: number, z: number, nx: number, ny: number, nz: number): void {
  const m = w.m;
  const i = w.count * 3;
  w.positions[i] = m[0] * x + m[1] * y + m[2] * z + m[3];
  w.positions[i + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
  w.positions[i + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
  const a = m[0] * nx + m[1] * ny + m[2] * nz;
  const b = m[4] * nx + m[5] * ny + m[6] * nz;
  const c = m[8] * nx + m[9] * ny + m[10] * nz;
  const len = Math.hypot(a, b, c) || 1;
  w.normals[i] = a / len;
  w.normals[i + 1] = b / len;
  w.normals[i + 2] = c / len;
  w.colors[i] = shade[0];
  w.colors[i + 1] = shade[1];
  w.colors[i + 2] = shade[2];
  w.count++;
}

type P3 = readonly [number, number, number];

/** One flat triangle, counter-clockwise seen from outside. */
export function tri(w: MeshWriter, a: P3, b: P3, c: P3, color: number): void {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx === 0 && ny === 0 && nz === 0) return;
  grow(w, 3);
  setShade(w, color);
  vertex(w, a[0], a[1], a[2], nx, ny, nz);
  vertex(w, b[0], b[1], b[2], nx, ny, nz);
  vertex(w, c[0], c[1], c[2], nx, ny, nz);
}

export function quad(w: MeshWriter, a: P3, b: P3, c: P3, d: P3, color: number): void {
  const keep = w.seed;
  tri(w, a, b, c, color);
  w.seed = keep; // both halves of a face share one shade
  tri(w, a, c, d, color);
}

/** Box standing on y, centred on x and z; optionally tapered towards the top. */
export function box(
  w: MeshWriter,
  x: number, y: number, z: number,
  sx: number, sy: number, sz: number,
  color: number,
  top = 1,
  topColor = color
): void {
  const a = sx / 2, b = sz / 2, c = a * top, d = b * top, h = y + sy;
  const p0: P3 = [x - a, y, z + b], p1: P3 = [x + a, y, z + b], p2: P3 = [x + a, y, z - b], p3: P3 = [x - a, y, z - b];
  const q0: P3 = [x - c, h, z + d], q1: P3 = [x + c, h, z + d], q2: P3 = [x + c, h, z - d], q3: P3 = [x - c, h, z - d];
  quad(w, p0, p1, q1, q0, color);
  quad(w, p1, p2, q2, q1, color);
  quad(w, p2, p3, q3, q2, color);
  quad(w, p3, p0, q0, q3, color);
  quad(w, q0, q1, q2, q3, topColor);
  quad(w, p3, p2, p1, p0, color);
}

/** Rectangular frustum: thatch layers, plinths, hipped roofs. */
export function hip(
  w: MeshWriter,
  x: number, y: number, z: number,
  sx0: number, sz0: number, sx1: number, sz1: number, h: number,
  color: number
): void {
  const a = sx0 / 2, b = sz0 / 2, c = sx1 / 2, d = sz1 / 2, t = y + h;
  const p0: P3 = [x - a, y, z + b], p1: P3 = [x + a, y, z + b], p2: P3 = [x + a, y, z - b], p3: P3 = [x - a, y, z - b];
  const q0: P3 = [x - c, t, z + d], q1: P3 = [x + c, t, z + d], q2: P3 = [x + c, t, z - d], q3: P3 = [x - c, t, z - d];
  quad(w, p0, p1, q1, q0, color);
  quad(w, p1, p2, q2, q1, color);
  quad(w, p2, p3, q3, q2, color);
  quad(w, p3, p0, q0, q3, color);
  quad(w, q0, q1, q2, q3, color);
  quad(w, p3, p2, p1, p0, color);
}

const pick = (paint: Paint, turn: number, up: number): number => (typeof paint === 'number' ? paint : paint(turn, up));

/**
 * Round body turned on a profile of [radius, height] pairs, smooth shaded. `depth` squashes it front to
 * back. `paint` can colour by angle and height, which is how cloth borders and sashes are drawn.
 */
export function lathe(
  w: MeshWriter,
  x: number, y: number, z: number,
  profile: readonly (readonly [number, number])[],
  paint: Paint,
  segments = 14,
  depth = 1
): void {
  segments = cut(w, segments, 4);
  const n = profile.length;
  const height = profile[n - 1][1] - profile[0][1] || 1;
  // Slope of the outline at each profile point gives the smooth normal
  const nr: number[] = [];
  const ny: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)];
    nr.push(b[1] - a[1]);
    ny.push(a[0] - b[0]);
  }
  grow(w, (n - 1) * segments * 6);
  for (let i = 0; i < n - 1; i++) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
    const up = ((y0 + y1) / 2 - profile[0][1]) / height;
    for (let s = 0; s < segments; s++) {
      const t0 = (s / segments) * Math.PI * 2, t1 = ((s + 1) / segments) * Math.PI * 2;
      const s0 = Math.sin(t0), c0 = Math.cos(t0), s1 = Math.sin(t1), c1 = Math.cos(t1);
      setShade(w, pick(paint, (s + 0.5) / segments, up));
      const put = (sn: number, cs: number, r: number, yy: number, k: number) =>
        vertex(w, x + sn * r, y + yy, z + cs * r * depth, sn * nr[k], ny[k], (cs * nr[k]) / depth);
      if (r0 > 0) {
        put(s0, c0, r0, y0, i);
        put(s1, c1, r0, y0, i);
        put(s1, c1, r1, y1, i + 1);
      }
      if (r1 > 0) {
        put(s0, c0, r0, y0, i);
        put(s1, c1, r1, y1, i + 1);
        put(s0, c0, r1, y1, i + 1);
      }
    }
  }
}

/** Ellipsoid, smooth shaded. */
export function blob(
  w: MeshWriter,
  x: number, y: number, z: number,
  rx: number, ry: number, rz: number,
  paint: Paint,
  segments = 12,
  rings = 8
): void {
  segments = cut(w, segments, 5);
  rings = cut(w, rings, 3);
  grow(w, segments * rings * 6);
  for (let i = 0; i < rings; i++) {
    const a0 = (i / rings) * Math.PI, a1 = ((i + 1) / rings) * Math.PI;
    for (let s = 0; s < segments; s++) {
      const t0 = (s / segments) * Math.PI * 2, t1 = ((s + 1) / segments) * Math.PI * 2;
      setShade(w, pick(paint, (s + 0.5) / segments, 1 - (i + 0.5) / rings));
      const put = (a: number, t: number) => {
        const nx = Math.sin(a) * Math.sin(t), ny = Math.cos(a), nz = Math.sin(a) * Math.cos(t);
        vertex(w, x + nx * rx, y + ny * ry, z + nz * rz, nx / rx, ny / ry, nz / rz);
      };
      if (i < rings - 1) {
        put(a1, t0);
        put(a1, t1);
        put(a0, t1);
      }
      if (i > 0) {
        put(a1, t0);
        put(a0, t1);
        put(a0, t0);
      }
      if (i === 0 && rings > 1) continue;
    }
  }
}

/** Tapered rod between two points: arms, poles, branches, beams. */
export function rod(w: MeshWriter, a: P3, b: P3, r0: number, r1: number, color: number, segments = 7): void {
  segments = cut(w, segments, 3);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const ax = dx / len, ay = dy / len, az = dz / len;
  // Any vector not parallel to the axis gives a frame
  const hx = Math.abs(ay) > 0.9 ? 1 : 0, hy = Math.abs(ay) > 0.9 ? 0 : 1;
  let ux = -az * hy, uy = az * hx, uz = ax * hy - ay * hx;
  const ul = Math.hypot(ux, uy, uz) || 1;
  ux /= ul; uy /= ul; uz /= ul;
  const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
  grow(w, segments * 12);
  setShade(w, color);
  for (let s = 0; s < segments; s++) {
    const t0 = (s / segments) * Math.PI * 2, t1 = ((s + 1) / segments) * Math.PI * 2;
    const n0x = ux * Math.cos(t0) + vx * Math.sin(t0), n0y = uy * Math.cos(t0) + vy * Math.sin(t0), n0z = uz * Math.cos(t0) + vz * Math.sin(t0);
    const n1x = ux * Math.cos(t1) + vx * Math.sin(t1), n1y = uy * Math.cos(t1) + vy * Math.sin(t1), n1z = uz * Math.cos(t1) + vz * Math.sin(t1);
    const A0: P3 = [a[0] + n0x * r0, a[1] + n0y * r0, a[2] + n0z * r0], A1: P3 = [a[0] + n1x * r0, a[1] + n1y * r0, a[2] + n1z * r0];
    const B0: P3 = [b[0] + n0x * r1, b[1] + n0y * r1, b[2] + n0z * r1], B1: P3 = [b[0] + n1x * r1, b[1] + n1y * r1, b[2] + n1z * r1];
    vertex(w, ...A0, n0x, n0y, n0z); vertex(w, ...A1, n1x, n1y, n1z); vertex(w, ...B1, n1x, n1y, n1z);
    vertex(w, ...A0, n0x, n0y, n0z); vertex(w, ...B1, n1x, n1y, n1z); vertex(w, ...B0, n0x, n0y, n0z);
    vertex(w, ...a, -ax, -ay, -az); vertex(w, ...A1, -ax, -ay, -az); vertex(w, ...A0, -ax, -ay, -az);
    vertex(w, ...b, ax, ay, az); vertex(w, ...B0, ax, ay, az); vertex(w, ...B1, ax, ay, az);
  }
}

/** The same triangles ordered nearest first from (ex, ey, ez), so hidden surfaces are rejected before shading. */
export function sortNearFirst(mesh: MeshData, ex: number, ey: number, ez: number): MeshData {
  const faces = mesh.count / 3;
  const { positions: p } = mesh;
  const distance = new Float32Array(faces);
  const order = new Uint32Array(faces);
  for (let f = 0; f < faces; f++) {
    const o = f * 9;
    const x = (p[o] + p[o + 3] + p[o + 6]) / 3 - ex;
    const y = (p[o + 1] + p[o + 4] + p[o + 7]) / 3 - ey;
    const z = (p[o + 2] + p[o + 5] + p[o + 8]) / 3 - ez;
    distance[f] = x * x + y * y + z * z;
    order[f] = f;
  }
  order.sort((a, b) => distance[a] - distance[b]);
  const pick = (from: Float32Array): Float32Array => {
    const out = new Float32Array(faces * 9);
    for (let f = 0; f < faces; f++) for (let k = 0, o = order[f] * 9; k < 9; k++) out[f * 9 + k] = from[o + k];
    return out;
  };
  return { positions: pick(p), normals: pick(mesh.normals), colors: pick(mesh.colors), count: mesh.count };
}

/** A smooth stretch of land: heights and colours come from functions of (x, z). */
export function terrain(
  w: MeshWriter,
  x0: number, x1: number, z0: number, z1: number,
  nx: number, nz: number,
  height: (x: number, z: number) => number,
  color: (x: number, z: number, y: number, up: number) => number,
  skip?: (x: number, z: number) => boolean
): void {
  const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, row = nz + 1;
  const ys = new Float32Array((nx + 1) * row), cs = new Uint32Array((nx + 1) * row), ns = new Float32Array((nx + 1) * row * 3);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = x0 + i * dx, z = z0 + j * dz, k = i * row + j, e = 0.12;
    ys[k] = height(x, z);
    const a = (height(x - e, z) - height(x + e, z)) / (2 * e), c = (height(x, z - e) - height(x, z + e)) / (2 * e), l = Math.hypot(a, 1, c);
    ns[k * 3] = a / l; ns[k * 3 + 1] = 1 / l; ns[k * 3 + 2] = c / l;
    cs[k] = color(x, z, ys[k], 1 / l);
  }
  grow(w, nx * nz * 6);
  const put = (i: number, j: number) => {
    const k = i * row + j, keep = w.grain;
    w.grain = 0.012;
    setShade(w, cs[k]);
    w.grain = keep;
    vertex(w, x0 + i * dx, ys[k], z0 + j * dz, ns[k * 3], ns[k * 3 + 1], ns[k * 3 + 2]);
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (skip?.(x0 + (i + 0.5) * dx, z0 + (j + 0.5) * dz)) continue;
    put(i, j); put(i, j + 1); put(i + 1, j + 1);
    put(i, j); put(i + 1, j + 1); put(i + 1, j);
  }
}

/**
 * A piece of cloth: `at(u, v)` gives its surface for u and v from 0 to 1. Its front faces the side from which
 * u runs left to right and v runs upwards. `back` draws the other side too.
 */
export function cloth(
  w: MeshWriter,
  nu: number, nv: number,
  at: (u: number, v: number) => readonly [number, number, number],
  paint: (u: number, v: number) => number,
  back = false
): void {
  const row = nv + 1, p = new Float32Array((nu + 1) * row * 3), n = new Float32Array(p.length);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.set(at(i / nu, j / nv), (i * row + j) * 3);
  // Normals from the neighbours; across the join when the first and last edges meet
  const closed = Math.hypot(p[0] - p[nu * row * 3], p[1] - p[nu * row * 3 + 1], p[2] - p[nu * row * 3 + 2]) < 1e-4;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const l = (closed && i === 0 ? nu - 1 : Math.max(0, i - 1)) * row + j, r = (closed && i === nu ? 1 : Math.min(nu, i + 1)) * row + j;
    const d = i * row + Math.max(0, j - 1), u = i * row + Math.min(nv, j + 1), o = (i * row + j) * 3;
    const ax = p[r * 3] - p[l * 3], ay = p[r * 3 + 1] - p[l * 3 + 1], az = p[r * 3 + 2] - p[l * 3 + 2];
    const bx = p[u * 3] - p[d * 3], by = p[u * 3 + 1] - p[d * 3 + 1], bz = p[u * 3 + 2] - p[d * 3 + 2];
    n[o] = ay * bz - az * by;
    n[o + 1] = az * bx - ax * bz;
    n[o + 2] = ax * by - ay * bx;
  }
  grow(w, nu * nv * (back ? 12 : 6));
  const put = (i: number, j: number, side: 1 | -1) => {
    const o = (i * row + j) * 3;
    vertex(w, p[o], p[o + 1], p[o + 2], n[o] * side, n[o + 1] * side, n[o + 2] * side);
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    setShade(w, paint((i + 0.5) / nu, (j + 0.5) / nv));
    put(i, j, 1); put(i + 1, j, 1); put(i + 1, j + 1, 1);
    put(i, j, 1); put(i + 1, j + 1, 1); put(i, j + 1, 1);
    if (!back) continue;
    put(i, j, -1); put(i + 1, j + 1, -1); put(i + 1, j, -1);
    put(i, j, -1); put(i, j + 1, -1); put(i + 1, j + 1, -1);
  }
}

export const mixHex = (a: number, b: number, t: number): number => {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
