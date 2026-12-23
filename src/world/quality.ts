/**
 * How finely to draw, and when a device needs less. Cost follows pixels, not geometry, so the canvas has a
 * pixel budget; devices that still fall behind step down one level at a time.
 */
const IDLE_FRAME_MS = 1000 / 30;

/** Whether to draw now: every screen refresh while the view moves, about 30 a second at rest. `last` is 0 before the first frame. */
export const frameDue = (last: number, now: number, busy: boolean): boolean => busy || last === 0 || now - last >= IDLE_FRAME_MS - 6;

/** Pixels drawn per frame and device-pixel-ratio cap, per quality level */
const BUDGET = new Float32Array([2_200_000, 1_500_000, 1_000_000, 650_000]);
const RATIO_CAP = new Float32Array([2, 1.4, 1.1, 0.85]);
const LAST_LEVEL = BUDGET.length - 1;
const PHONE_CAP = 1.75;

export function pixelRatioFor(width: number, height: number, deviceRatio: number, level: number): number {
  const l = Math.min(LAST_LEVEL, level);
  const cap = width < 700 ? Math.max(1, Math.min(PHONE_CAP, RATIO_CAP[l])) : RATIO_CAP[l];
  return Math.max(0.6, Math.min(deviceRatio, cap, Math.sqrt(BUDGET[l] / (width * height))));
}

const AVERAGE = 0;
const LEVEL = 1;
const FRAMES = 2;
const SETTLE = 20;
const SETTLE_FAST = 8;
/** Longest an interval may count, in targets, so one hitch cannot lower the quality alone */
const WORST = 4;

/** Frames ignored at the start, while the page itself is still loading */
const WARM_UP = 30;

/** [running average of interval ÷ target, level, frames since the last change] */
export const createPace = (): Float32Array => new Float32Array([1, 0, -WARM_UP]);

/**
 * Feeds one resting-frame interval (ms) and returns the quality level. Only resting frames are measured: their
 * 30 fps target is reachable even where the browser itself is limited to 30, such as low-power mode.
 */
export function samplePace(pace: Float32Array, interval: number): number {
  if (interval > 1000) return pace[LEVEL]; // the tab was hidden
  if (pace[FRAMES]++ < 0) return pace[LEVEL];
  pace[AVERAGE] += (Math.min(WORST, interval / IDLE_FRAME_MS) - pace[AVERAGE]) * 0.08;
  const wait = pace[AVERAGE] > 2 ? SETTLE_FAST : SETTLE;
  if (pace[AVERAGE] > 1.4 && pace[FRAMES] >= wait && pace[LEVEL] < LAST_LEVEL) {
    pace[LEVEL]++;
    pace[AVERAGE] = 1;
    pace[FRAMES] = 0;
  }
  return pace[LEVEL];
}
