import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ARCHIVE } from './archive';
import { HERITAGE_TABS } from '../constants/culturalManuscript';
import { FOLKLORE_STORIES } from '../data/folkloreData';
import {
  ATTIRE_HERITAGE, CULINARY_HERITAGE, DANCE_HERITAGE, FESTIVAL_HERITAGE, INSTRUMENT_HERITAGE, MAGARAT_HISTORY,
} from '../data/heritageData';

/** Every piece of text in a record, apart from codes the page never showed */
const texts = (value: unknown, key = ''): string[] => {
  if (['id', 'category', 'type', 'genderCategory', 'dialect', 'dialectText'].includes(key)) return [];
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((v) => texts(v));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => texts(v, k));
  return [];
};

describe('archive', () => {
  const sources = {
    dances: DANCE_HERITAGE, history: MAGARAT_HISTORY, festivals: FESTIVAL_HERITAGE, attire: ATTIRE_HERITAGE,
    instruments: INSTRUMENT_HERITAGE, culinary: CULINARY_HERITAGE, manuscript: FOLKLORE_STORIES,
  } as const;

  it('keeps every text of every topic', () => {
    for (const { id } of HERITAGE_TABS) {
      expect(ARCHIVE[id].map((e) => e.id), id).toEqual(sources[id].map((s) => s.id));
      sources[id].forEach((source, i) => {
        const shown = texts(ARCHIVE[id][i]).join('\n');
        // Story titles carry their Nepali name in brackets; the page shows it on its own line
        for (const text of texts(source)) for (const part of text.split(/ \((?=[\u0900-\u097F][^()]*\)$)/)) {
          expect(shown.includes(part.replace(/\)$/, '')), `${source.id}: ${part}`).toBe(true);
        }
      });
    }
  });

  it('has short topic names and the same quiet look as the other pages', () => {
    for (const tab of HERITAGE_TABS) expect(tab.label.length, tab.label).toBeLessThanOrEqual(12);
    const page = ['CulturalManuscript', 'HeritageCards'].map((f) => readFileSync(`src/components/${f}.tsx`, 'utf8')).join('\n');
    expect(page).not.toMatch(/isBright|text-xs|amber-|stone-/);
    expect(page).toContain('word-akkha');
    expect(page).toContain('word-deva');
    expect(page).toContain('min-h-11');
  });
});
