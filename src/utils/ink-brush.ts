/**
 * Ink-brush width model for the tracing canvas.
 * Pure scalar arithmetic over a flat state record: no arrays, no per-point allocation.
 *
 * - Real stylus pressure (anything other than the 0 / 0.5 mouse & touch defaults) drives width directly.
 * - Otherwise width follows velocity: a slow, deliberate stroke pools ink; a fast flick thins it.
 * - The width is smoothed toward its target and clamped to [MIN, MAX] × base.
 */
export interface InkState {
  /** True once the current stroke has a previous point. */
  started: boolean;
  lastX: number;
  lastY: number;
  lastT: number;
  /** Smoothed brush width (px). */
  width: number;
}

export const INK_MIN_FACTOR = 0.35;
export const INK_MAX_FACTOR = 1.6;
/** Lerp factor toward the target width per point. */
export const INK_SMOOTHING = 0.35;
/** Velocity (px/ms) at which the brush reaches its thinnest velocity-driven width. */
const INK_FAST_VELOCITY = 2.5;

export function createInkState(): InkState {
  return { started: false, lastX: 0, lastY: 0, lastT: 0, width: 0 };
}

export function resetInk(state: InkState): void {
  state.started = false;
  state.lastX = 0;
  state.lastY = 0;
  state.lastT = 0;
  state.width = 0;
}

export function inkWidth(
  state: InkState,
  x: number,
  y: number,
  tMs: number,
  pressure: number,
  base: number
): number {
  if (!state.started) {
    state.started = true;
    state.lastX = x;
    state.lastY = y;
    state.lastT = tMs;
    state.width = base;
    return base;
  }

  const dx = x - state.lastX;
  const dy = y - state.lastY;
  const dt = tMs - state.lastT;
  const velocity = Math.sqrt(dx * dx + dy * dy) / (dt > 1 ? dt : 1);

  let target: number;
  if (pressure !== 0 && pressure !== 0.5) {
    target = base * (0.45 + 1.1 * pressure);
  } else {
    // 0 px/ms → 1.4 × base, ≥ INK_FAST_VELOCITY → 0.4 × base
    const v = velocity < INK_FAST_VELOCITY ? velocity / INK_FAST_VELOCITY : 1;
    target = base * (1.4 - v);
  }

  let w = state.width + (target - state.width) * INK_SMOOTHING;
  const min = INK_MIN_FACTOR * base;
  const max = INK_MAX_FACTOR * base;
  if (w < min) w = min;
  else if (w > max) w = max;

  state.width = w;
  state.lastX = x;
  state.lastY = y;
  state.lastT = tMs;
  return w;
}
