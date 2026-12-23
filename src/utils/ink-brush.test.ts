import { describe, it, expect } from 'vitest';
import { createInkState, inkWidth, resetInk } from './ink-brush';

const BASE = 10;

/** Feeds a straight horizontal stroke and returns the final brush width. */
const stroke = (stepPx: number, stepMs: number, steps: number, pressure = 0.5) => {
  const s = createInkState();
  let w = 0;
  for (let i = 0; i < steps; i++) w = inkWidth(s, i * stepPx, 0, i * stepMs, pressure, BASE);
  return w;
};

describe('ink brush width model', () => {
  it('a slow, deliberate stroke pools more ink than a fast flick', () => {
    expect(stroke(1, 16, 30)).toBeGreaterThan(stroke(40, 16, 30));
  });

  it('width always stays within [0.35, 1.6] × base', () => {
    for (const [px, ms] of [
      [0, 16],
      [0.2, 40],
      [200, 1],
      [5000, 0],
    ]) {
      const s = createInkState();
      for (let i = 0; i < 50; i++) {
        const w = inkWidth(s, i * px, 0, i * ms, 0.5, BASE);
        expect(w).toBeGreaterThanOrEqual(0.35 * BASE - 1e-9);
        expect(w).toBeLessThanOrEqual(1.6 * BASE + 1e-9);
      }
    }
  });

  it('real stylus pressure drives width; mouse defaults (0 and 0.5) fall back to velocity', () => {
    expect(stroke(4, 16, 30, 1)).toBeGreaterThan(stroke(4, 16, 30, 0.1));
    expect(stroke(4, 16, 30, 0)).toBeCloseTo(stroke(4, 16, 30, 0.5), 6);
  });

  it('starts every stroke at the base width and resets cleanly', () => {
    const s = createInkState();
    expect(inkWidth(s, 0, 0, 0, 0.5, BASE)).toBeCloseTo(BASE, 6);
    for (let i = 1; i < 20; i++) inkWidth(s, i * 50, 0, i * 16, 0.5, BASE);
    resetInk(s);
    expect(inkWidth(s, 500, 500, 9999, 0.5, BASE)).toBeCloseTo(BASE, 6);
  });

  it('keeps scalar state only (no arrays allocated per point)', () => {
    const s = createInkState();
    for (const v of Object.values(s)) expect(typeof v === 'number' || typeof v === 'boolean').toBe(true);
  });
});
