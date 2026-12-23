import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createPace, frameDue, pixelRatioFor, samplePace } from './quality';
import { box, createWriter, finishWriter, place, sortNearFirst } from './mesh-writer';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('drawing resolution', () => {
  it('keeps the canvas inside a pixel budget and never goes above the screen', () => {
    const r = pixelRatioFor(1440, 812, 2, 0);
    expect(1440 * r * 812 * r).toBeLessThanOrEqual(2_300_000);
    expect(r).toBeGreaterThan(1.2);
    expect(pixelRatioFor(390, 764, 1, 0)).toBe(1);
  });
  it('gets coarser with every quality step but stays readable', () => {
    const steps = [0, 1, 2, 3].map((level) => pixelRatioFor(1440, 812, 2, level));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThan(steps[i - 1]);
    expect(pixelRatioFor(3840, 2100, 2, 9)).toBeGreaterThanOrEqual(0.6);
  });
});

describe('frame pacing', () => {
  const run = (interval: number, frames: number) => {
    const pace = createPace();
    let level = 0;
    for (let i = 0; i < frames; i++) level = samplePace(pace, interval);
    return level;
  };
  it('leaves a device that keeps up alone', () => {
    expect(run(33.4, 600)).toBe(0);
    expect(run(40, 600)).toBe(0); // every third frame of a 75 Hz screen
  });
  it('steps down on a slow device, and only as far as the last step', () => {
    expect(run(70, 60)).toBeGreaterThan(0);
    expect(run(200, 5000)).toBe(3);
  });
  it('ignores single hitches and returns from a hidden tab', () => {
    const pace = createPace();
    for (let i = 0; i < 300; i++) samplePace(pace, i % 60 === 0 ? 5000 : 33.4);
    expect(samplePace(pace, 33.4)).toBe(0);
  });
});

describe('near faces are drawn first', () => {
  it('orders whole triangles by distance and loses none', () => {
    const w = createWriter(8);
    for (const z of [-30, 2, -10]) place(w, 0, 0, z, {}, () => box(w, 0, 0, 0, 1, 1, 1, 0x808080));
    const mesh = finishWriter(w);
    const sum = mesh.positions.reduce((a, b) => a + b, 0);
    const sorted = sortNearFirst(mesh, 0, 0, 12);
    expect(sorted.count).toBe(mesh.count);
    expect(sorted.positions.reduce((a, b) => a + b, 0)).toBeCloseTo(sum, 2);
    let last = -1;
    for (let f = 0; f < sorted.count / 3; f++) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) {
        x += sorted.positions[f * 9 + k * 3] / 3;
        y += sorted.positions[f * 9 + k * 3 + 1] / 3;
        z += sorted.positions[f * 9 + k * 3 + 2] / 3;
      }
      const d = Math.hypot(x, y, z - 12);
      expect(d).toBeGreaterThanOrEqual(last - 1e-3);
      last = d;
    }
  });
});

describe('the page stays free while a village is built', () => {
  it('builds sets in a worker and compiles shaders without blocking', () => {
    const stage = read('src/world/stage.ts');
    expect(stage.includes('new Worker(')).toBe(true);
    expect(stage.includes('compileAsync(')).toBe(true);
    expect(read('src/world/set-worker.ts').includes('three')).toBe(false);
  });
  it('puts no live blur or blend over the moving picture', () => {
    expect(read('src/components/AppShell.tsx').includes('backdrop-blur-xl')).toBe(false);
    const css = read('src/index.css');
    expect(css.includes('mix-blend-mode')).toBe(false);
    expect(/@keyframes beckon \{[^}]*box-shadow/.test(css)).toBe(false);
  });
});

describe('frame rate', () => {
  const drawn = (step: number, busy: boolean): number => {
    let last = 0, count = 0;
    for (let now = 1000; now < 2000; now += step) if (frameDue(last, now, busy)) { count++; last = now; }
    return count;
  };

  it('a scene that starts, or resumes, at rest draws its first frame', () => {
    expect(frameDue(0, 5000, false)).toBe(true);
  });

  it('rests near 30 fps on common screens and runs at full speed while the view moves', () => {
    for (const hz of [60, 75, 90, 120, 144]) {
      expect(drawn(1000 / hz, false)).toBeGreaterThanOrEqual(24);
      expect(drawn(1000 / hz, false)).toBeLessThanOrEqual(37);
    }
    expect(drawn(1000 / 60, true)).toBeGreaterThanOrEqual(59);
  });
});

describe('stepping down', () => {
  it('one long hitch does not lower the quality', () => {
    const pace = createPace();
    for (let i = 0; i < 100; i++) samplePace(pace, 33.4);
    samplePace(pace, 900);
    for (let i = 0; i < 100; i++) samplePace(pace, 33.4);
    expect(samplePace(pace, 33.4)).toBe(0);
  });

  it('a very slow device reaches the lightest level within 60 frames', () => {
    const pace = createPace();
    for (let i = 0; i < 60; i++) samplePace(pace, 240);
    expect(samplePace(pace, 240)).toBe(3);
  });

  it('a busy first second does not count', () => {
    const pace = createPace();
    for (let i = 0; i < 25; i++) samplePace(pace, 150);
    for (let i = 0; i < 100; i++) samplePace(pace, 33.4);
    expect(samplePace(pace, 33.4)).toBe(0);
  });

  it('phones stay at one canvas pixel per CSS pixel or better', () => {
    expect(pixelRatioFor(390, 700, 3, 3)).toBeGreaterThanOrEqual(1);
  });
});
