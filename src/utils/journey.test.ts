import { describe, it, expect } from 'vitest';
import { JOURNEY_CHAPTERS, CHAPTER_RULE_KIND, CHAPTER_RULE_COUNT } from '../data/journeyData';
import {
  computeChapterStates,
  currentChapterIndex,
  resolveSeal,
  CHAPTER_LOCKED,
  CHAPTER_OPEN,
  CHAPTER_DONE,
} from './journey';
import { isNavTabId } from './hash-route';

const fresh = () => ({ openedChapterIds: [] as string[], tracedGlyphIds: [] as string[], completedLessonIds: ['lesson-1'] });
const ids = (n: number) => JOURNEY_CHAPTERS.slice(0, n).map((c) => c.id);
const glyphs = (n: number) => Array.from({ length: n }, (_, i) => `g${i}`);

describe('Roots Path journey data', () => {
  it('has 9 chapters with unique ids, valid destinations and real vocabulary seals', () => {
    expect(JOURNEY_CHAPTERS).toHaveLength(9);
    expect(new Set(JOURNEY_CHAPTERS.map((c) => c.id)).size).toBe(9);
    for (const c of JOURNEY_CHAPTERS) {
      expect(isNavTabId(c.tab), c.id).toBe(true);
      expect(c.story.length, c.id).toBeGreaterThan(0);
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.titleNepali.length).toBeGreaterThan(0);
      for (const sealId of c.sealIds) expect(resolveSeal(sealId), `${c.id} → ${sealId}`).toBeDefined();
    }
  });

  it('compiles unlock rules into parallel typed arrays', () => {
    expect(CHAPTER_RULE_KIND).toBeInstanceOf(Uint8Array);
    expect(CHAPTER_RULE_COUNT).toBeInstanceOf(Uint8Array);
    expect(CHAPTER_RULE_KIND.length).toBe(JOURNEY_CHAPTERS.length);
    expect(CHAPTER_RULE_COUNT.length).toBe(JOURNEY_CHAPTERS.length);
  });
});

describe('computeChapterStates', () => {
  it('opens only the first chapter for a new learner', () => {
    const s = computeChapterStates(fresh());
    expect(s[0]).toBe(CHAPTER_OPEN);
    for (let i = 1; i < s.length; i++) expect(s[i]).toBe(CHAPTER_LOCKED);
  });

  it('reading a story chapter completes it and opens the next', () => {
    const s = computeChapterStates({ ...fresh(), openedChapterIds: ids(1) });
    expect(s[0]).toBe(CHAPTER_DONE);
    expect(s[1]).toBe(CHAPTER_OPEN);
    expect(s[2]).toBe(CHAPTER_LOCKED);
  });

  it('the letters chapter needs traced glyphs, not just reading', () => {
    const idx = JOURNEY_CHAPTERS.findIndex((c) => c.rule.kind === 'glyphs');
    expect(idx).toBeGreaterThan(0);
    const need = JOURNEY_CHAPTERS[idx].rule.count;
    const short = computeChapterStates({ ...fresh(), openedChapterIds: ids(idx + 1), tracedGlyphIds: glyphs(need - 1) });
    expect(short[idx]).toBe(CHAPTER_OPEN);
    expect(short[idx + 1]).toBe(CHAPTER_LOCKED);
    const enough = computeChapterStates({ ...fresh(), openedChapterIds: ids(idx + 1), tracedGlyphIds: glyphs(need) });
    expect(enough[idx]).toBe(CHAPTER_DONE);
    expect(enough[idx + 1]).toBe(CHAPTER_OPEN);
  });

  it('the lessons chapter needs completed lessons', () => {
    const idx = JOURNEY_CHAPTERS.findIndex((c) => c.rule.kind === 'lessons');
    expect(idx).toBeGreaterThan(0);
    const need = JOURNEY_CHAPTERS[idx].rule.count;
    const all = { openedChapterIds: ids(9), tracedGlyphIds: glyphs(40) };
    const lessons = (n: number) => Array.from({ length: n }, (_, i) => `lesson-${i + 1}`);
    expect(computeChapterStates({ ...all, completedLessonIds: lessons(need - 1) })[idx]).toBe(CHAPTER_OPEN);
    expect(computeChapterStates({ ...all, completedLessonIds: lessons(need) })[idx]).toBe(CHAPTER_DONE);
  });

  it('a chapter is never open before the one above it is done, even if its own rule is met', () => {
    const s = computeChapterStates({ ...fresh(), openedChapterIds: [JOURNEY_CHAPTERS[3].id], tracedGlyphIds: glyphs(40) });
    expect(s[0]).toBe(CHAPTER_OPEN);
    expect(s[3]).toBe(CHAPTER_LOCKED);
  });

  it('writes into a caller-owned buffer without allocating a new one', () => {
    const out = new Uint8Array(JOURNEY_CHAPTERS.length);
    const a = computeChapterStates(fresh(), out);
    const b = computeChapterStates({ ...fresh(), openedChapterIds: ids(2) }, out);
    expect(a).toBe(out);
    expect(b).toBe(out);
    expect(out[1]).toBe(CHAPTER_DONE);
  });

  it('currentChapterIndex is the first chapter not yet done (-1 when the path is complete)', () => {
    expect(currentChapterIndex(computeChapterStates(fresh()))).toBe(0);
    expect(currentChapterIndex(computeChapterStates({ ...fresh(), openedChapterIds: ids(2) }))).toBe(2);
    const done = new Uint8Array(JOURNEY_CHAPTERS.length).fill(CHAPTER_DONE);
    expect(currentChapterIndex(done)).toBe(-1);
  });
});
