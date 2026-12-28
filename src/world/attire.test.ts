import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { AVATAR_ITEMS } from '../data/avatarData';
import { buildSet } from './sets';
import { cloth, createWriter, finishWriter } from './mesh-writer';

describe('cloth', () => {
  it('has smooth unit normals and two sides', () => {
    const w = createWriter(4);
    cloth(w, 6, 3, (u, v) => [u, Math.sin(u * 3) * 0.1, v], () => 0xaa2233, true);
    const { normals, count } = finishWriter(w);
    expect(count).toBe(6 * 3 * 12);
    let up = 0;
    for (let i = 0; i < count; i++) {
      expect(Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2])).toBeCloseTo(1, 4);
      if (normals[i * 3 + 1] > 0) up++;
    }
    expect(up).toBe(count / 2);
  });
});

describe('attire', () => {
  const set = buildSet('attire');
  it('has a separate garment, a place to look and a close view for every piece', () => {
    for (const { id } of AVATAR_ITEMS) {
      const piece = set.actors.filter((a) => a.id === id);
      expect(piece, id).toHaveLength(1);
      expect(piece[0].mesh.count, id).toBeGreaterThan(100);
      expect(set.anchors[id], id).toHaveLength(3);
      expect(set.near?.[id], id).toBeLessThan(1);
    }
    for (const who of ['woman', 'man']) expect(set.anchors[who], who).toHaveLength(3);
  });
  it('dresses a woman and a man in their own pieces, worn from the start', () => {
    const of = (who: string) => AVATAR_ITEMS.filter((i) => i.wearer === who).map((i) => i.id.split('-')[1]);
    expect(of('woman')).toEqual(['sirbandi', 'mundri', 'dhugri', 'kantha', 'cholo', 'ghalek', 'patuka']);
    expect(of('man')).toEqual(['dhaka', 'bhangra', 'kachhad']);
    expect(AVATAR_ITEMS.every((i) => i.isEquipped)).toBe(true);
  });
  it('is worn by people, not drawn on a cut-out', () => {
    const page = readFileSync('src/components/AvatarWardrobe.tsx', 'utf8');
    expect(page.includes('<svg')).toBe(false);
    expect(page.includes('set="attire"')).toBe(true);
  });
});
