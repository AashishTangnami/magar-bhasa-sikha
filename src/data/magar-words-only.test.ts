import { describe, expect, it } from 'vitest';
import { greetingWord } from './courtyard';
import { CONVERSATION_SCENARIOS } from './conversationsData';
import * as dialects from './dialectData';
import * as heritage from './heritageData';
import * as lessons from './lessonsData';
import * as library from './wikibooksVocabulary';

/** Sewa is a Rai greeting and Tashi Delek a Sherpa one (reported by a Magar reader, 2026-12-23). */
const NOT_MAGAR = /\bsewa(ro)?\b|tashi|delek|सेवा|तासी|ताशी|देलेक|𑀲𑁂𑀯𑀸|𑀢𑀸𑀲𑀻/i;

describe('greetings from other languages', () => {
  it('are never taught as Magar', () => {
    for (const [name, data] of Object.entries({ CONVERSATION_SCENARIOS, dialects, heritage, lessons, library })) {
      const found = JSON.stringify(data).match(NOT_MAGAR);
      expect(found?.[0] ?? null, name).toBeNull();
    }
  });

  it('leave every home greeting with Jhorle', () => {
    for (const language of ['dhut', 'kham', 'kaike'] as const) expect(greetingWord(language).roman).toBe('Jhorle');
  });

  it('keeps Mejhor, which is Magar, as the other Dhut hello', () => {
    expect(greetingWord('dhut').also).toBe('Mejhor');
  });

  it('spells Jhorle one way in Akkha', () => {
    expect(JSON.stringify({ CONVERSATION_SCENARIOS, dialects, heritage, lessons, library }).includes('𑀚𑁄𑀭𑁆𑀮𑁂')).toBe(false);
  });
});
