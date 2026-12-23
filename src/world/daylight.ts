/**
 * Light for the 3D world. Each part of the day is one flat Float32Array so a change of light is a
 * plain lerp into a reused buffer. Colours are sRGB hex here and linear floats in the buffers.
 */
export type DayPart = 'dawn' | 'day' | 'dusk' | 'night';
export const DAY_PARTS: readonly DayPart[] = ['dawn', 'day', 'dusk', 'night'];

/** Offsets into a daylight buffer */
export const L_SKY_TOP = 0;
export const L_SKY_MID = 3;
export const L_SKY_LOW = 6;
export const L_SUN = 9;
export const L_AIR = 12;
export const L_EARTH = 15;
export const L_FOG = 18;
export const L_SUN_POWER = 21;
export const L_AIR_POWER = 22;
export const L_SUN_X = 23;
export const L_SUN_Y = 24;
export const L_SUN_Z = 25;
export const L_FIRE = 26;
export const L_GLOW = 27;
export const L_STARS = 28;
export const DAYLIGHT_SIZE = 29;

/** sRGB channel (0–255) → linear 0–1 */
export const toLinear = (c: number): number => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

interface Recipe {
  readonly colors: readonly [number, number, number, number, number, number, number];
  readonly sunPower: number;
  readonly airPower: number;
  readonly sun: readonly [number, number, number];
  readonly fire: number;
  readonly glow: number;
  readonly stars: number;
}

const mix = (r: Recipe): Float32Array => {
  const out = new Float32Array(DAYLIGHT_SIZE);
  for (let i = 0; i < r.colors.length; i++) {
    out[i * 3] = toLinear((r.colors[i] >> 16) & 255);
    out[i * 3 + 1] = toLinear((r.colors[i] >> 8) & 255);
    out[i * 3 + 2] = toLinear(r.colors[i] & 255);
  }
  out[L_SUN_POWER] = r.sunPower;
  out[L_AIR_POWER] = r.airPower;
  out[L_SUN_X] = r.sun[0];
  out[L_SUN_Y] = r.sun[1];
  out[L_SUN_Z] = r.sun[2];
  out[L_FIRE] = r.fire;
  out[L_GLOW] = r.glow;
  out[L_STARS] = r.stars;
  return out;
};

/** colours: sky top, sky middle, horizon, sun or moon light, sky fill, ground bounce, haze */
export const DAYLIGHT: Readonly<Record<DayPart, Float32Array>> = {
  dawn: mix({
    colors: [0x8fb0d0, 0xf0cfae, 0xffd9ae, 0xffc48a, 0xc9d3ea, 0xb08a66, 0xf3d3b4],
    sunPower: 2.8,
    airPower: 2.1,
    sun: [7.5, 5.2, 5.5],
    fire: 3,
    glow: 0.35,
    stars: 0,
  }),
  day: mix({
    colors: [0x5f9fd2, 0xa9d0e6, 0xe9f1ea, 0xfff1d6, 0xcfe3f5, 0xb9a27c, 0xd3e3e6],
    sunPower: 2.9,
    airPower: 2.35,
    sun: [5, 9.5, 6],
    fire: 2,
    glow: 0.05,
    stars: 0,
  }),
  dusk: mix({
    colors: [0x39416f, 0xb46f79, 0xf6a868, 0xffb98a, 0xaaa2cf, 0x7a5a52, 0xb98087],
    sunPower: 1.9,
    airPower: 2.2,
    sun: [-7, 4.2, 5],
    fire: 7,
    glow: 0.9,
    stars: 0.25,
  }),
  night: mix({
    colors: [0x0c1430, 0x1d2a52, 0x3a4774, 0x9db8f0, 0x5468a6, 0x33304a, 0x24305a],
    sunPower: 1.2,
    airPower: 1.55,
    sun: [-5, 8, 5],
    fire: 9,
    glow: 1,
    stars: 1,
  }),
};

export function dayPartAt(hour: number): DayPart {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'dusk';
  return 'night';
}

export function blendDaylight(from: Float32Array, to: Float32Array, t: number, out: Float32Array): Float32Array {
  if (t >= 1) {
    out.set(to);
    return out;
  }
  for (let i = 0; i < DAYLIGHT_SIZE; i++) out[i] = from[i] + (to[i] - from[i]) * t;
  return out;
}
