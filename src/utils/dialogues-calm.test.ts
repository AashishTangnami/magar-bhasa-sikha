import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DailyConversationLab } from '../components/DailyConversationLab';
import { CONVERSATION_SCENARIOS } from '../data/conversationsData';
import { DialectId } from '../types';

const page = (activeDialect: DialectId) =>
  renderToStaticMarkup(createElement(DailyConversationLab, { activeDialect })).replaceAll('&#x27;', "'");
/** What a learner sees before opening anything */
const visible = (html: string) => html.replace(/<details[\s\S]*?<\/details>/g, ' ');
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

const first = CONVERSATION_SCENARIOS[0];
const turn = first.turns[0];

describe('dialogues stay calm', () => {
  for (const dialect of ['dhut', 'kham', 'kaike'] as const) {
    it(`opens with little to read in ${dialect}`, () => {
      const seen = visible(page(dialect));
      expect(words(seen)).toBeLessThan(120);
      expect(seen.includes(turn.prompt.dialects[dialect].roman)).toBe(true);
      expect(seen.includes(turn.prompt.english)).toBe(true);
      expect(seen.match(/word-akkha/g)?.length).toBe(1);
    });
  }

  it('keeps Devanagari and the other dialects one tap away', () => {
    const html = page('dhut');
    const more = html.match(/<details[\s\S]*?<\/details>/)?.[0] ?? '';
    expect(/<details[^>]*\sopen/.test(more)).toBe(false);
    for (const text of [turn.prompt.dialects.dhut.devanagari, turn.prompt.dialects.kham.roman, turn.prompt.dialects.kaike.roman]) {
      expect(more.includes(text), text).toBe(true);
      expect(visible(html).includes(text), text).toBe(false);
    }
  });

  it('saves the notes for later and does not label the replies', () => {
    const html = page('dhut');
    expect(html.includes(first.culturalInsight)).toBe(false);
    expect(/honorific/i.test(html)).toBe(false);
    for (const o of turn.options) expect(html.includes(o.culturalNuance)).toBe(false);
  });

  it('runs day by day, in order', () => {
    const html = page('dhut');
    CONVERSATION_SCENARIOS.forEach((s, i) => {
      expect(s.dayNumber).toBe(i + 1);
      expect(html.includes(`Day ${i + 1}<`), s.id).toBe(true);
    });
  });

  it('names each talk in a word or two', () => {
    for (const s of CONVERSATION_SCENARIOS) {
      expect(s.shortTitle.split(' ').length <= 2, s.id).toBe(true);
      expect(s.shortTitle.length <= 12, s.id).toBe(true);
    }
  });
});
