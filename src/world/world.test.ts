import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SCENES } from '../data/scenes';
import { COURTYARD_SPOTS } from '../data/courtyard';
import { SET_IDS, SetId, buildSet } from './sets';
import { box, createWriter, finishWriter, terrain } from './mesh-writer';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('mesh writer', () => {
  it('writes positions, unit normals and colours in step', () => {
    const w = createWriter(4);
    box(w, 0, 0, 0, 1, 2, 1, 0xff0000);
    const { positions, normals, colors, count } = finishWriter(w);
    expect(count).toBe(36);
    expect(positions).toHaveLength(count * 3);
    expect(normals).toHaveLength(count * 3);
    expect(colors).toHaveLength(count * 3);
    for (let i = 0; i < count; i++) {
      expect(Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2])).toBeCloseTo(1, 4);
    }
  });
});

describe('terrain', () => {
  it('writes a smooth, upward-facing sheet and leaves out skipped cells', () => {
    const w = createWriter(4);
    terrain(w, 0, 4, 0, 4, 4, 4, (x, z) => x * 0.5 + z * 0.25, () => 0x779955, (x, z) => x < 1 && z < 1);
    const { positions, normals, count } = finishWriter(w);
    expect(count).toBe((16 - 1) * 6);
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      expect(positions[o + 1]).toBeCloseTo(positions[o] * 0.5 + positions[o + 2] * 0.25, 4);
      expect(Math.hypot(normals[o], normals[o + 1], normals[o + 2])).toBeCloseTo(1, 4);
      expect(normals[o + 1]).toBeGreaterThan(0);
    }
  });
});

describe('every set can be drawn', () => {
  for (const id of SET_IDS) {
    it(`${id}: finite geometry on a phone-sized budget`, () => {
      const set = buildSet(id);
      let vertices = 0;
      for (const mesh of [set.solid, set.glow, ...set.actors.map((a) => a.mesh)]) {
        vertices += mesh.count;
        expect(mesh.positions.every(Number.isFinite)).toBe(true);
        expect(mesh.normals.every(Number.isFinite)).toBe(true);
      }
      expect(vertices).toBeGreaterThan(5_000);
      expect(vertices).toBeLessThan(260_000);
    });
  }

  it('has an anchor for every hotspot of every scene', () => {
    for (const scene of SCENES) {
      const set = buildSet(scene.id as SetId);
      for (const h of scene.hotspots) expect(set.anchors[h.id], `${scene.id}/${h.id}`).toHaveLength(3);
    }
  });

  it('shows every scene in the village, with a second view for upright screens', () => {
    expect(SET_IDS.includes('village')).toBe(true);
    const set = buildSet('village');
    for (const scene of SCENES) expect(set.anchors[scene.id], scene.id).toHaveLength(3);
    expect(set.tall).toBeDefined();
  });

  it('has an anchor for every courtyard spot in all three homes', () => {
    for (const home of ['home-dhut', 'home-kham', 'home-kaike'] as const) {
      const set = buildSet(home);
      for (const spot of COURTYARD_SPOTS) expect(set.anchors[spot.id], `${home}/${spot.id}`).toHaveLength(3);
    }
  });
});

describe('the stage is a good guest on the device', () => {
  const stage = read('src/world/stage.ts');
  const component = read('src/components/WorldStage.tsx');
  it('downloads Three.js only when a stage is shown', () => {
    expect(component.includes("import('../world/stage')")).toBe(true);
    expect(/from 'three'/.test(component)).toBe(false);
    expect(read('src/App.tsx').includes('three')).toBe(false);
  });
  it('falls back to the drawing, rests off screen, and respects reduced motion', () => {
    expect(component.includes('SceneArt')).toBe(true);
    expect(component.includes('IntersectionObserver')).toBe(true);
    expect(component.includes('visibilitychange')).toBe(true);
    expect(component.includes('prefers-reduced-motion')).toBe(true);
    expect(component.includes('webglcontextlost')).toBe(true);
  });
  it('places pins that appear while the picture is still, without waiting for a frame', () => {
    expect(/useLayoutEffect\(\(\) => \{\s*places\.current\.forEach/.test(component)).toBe(true);
  });
  it('uses no deprecated Three.js API and frees its memory', () => {
    for (const name of ['PCFSoftShadowMap', 'new Clock', 'LightProbe']) expect(stage.includes(name), name).toBe(false);
    expect(stage.includes('.dispose()')).toBe(true);
  });
});
