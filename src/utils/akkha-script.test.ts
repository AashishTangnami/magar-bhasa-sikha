import { describe, it, expect } from 'vitest';
import { devaToAkkha } from './akkha-script';
import { romanToAkkha } from './transliteration';

describe('Akkha is derived from Devanagari, so one word has one spelling', () => {
  it('writes the greeting with JHA, joined vowels and a virama', () => {
    expect(devaToAkkha('झोर्ले')).toBe('𑀛𑁄𑀭𑁆𑀮𑁂');
    expect(devaToAkkha('डी')).toBe('𑀟𑀻');
    expect(devaToAkkha('नाको कुन्च ले?')).toBe('𑀦𑀸𑀓𑁄 𑀓𑀼𑀦𑁆𑀘 𑀮𑁂?');
  });
  it('leaves other characters alone', () => {
    expect(devaToAkkha('')).toBe('');
    expect(devaToAkkha('abc 1')).toBe('abc 1');
  });
});

describe('phonetic typing joins vowels to consonants', () => {
  it('types the greeting the way it is spelled', () => {
    expect(romanToAkkha('jhorle').devanagari).toBe('झोर्ले');
    expect(romanToAkkha('Jhorle').akkha).toBe('𑀛𑁄𑀭𑁆𑀮𑁂');
  });
  it('writes matras after consonants and full vowels elsewhere', () => {
    expect(romanToAkkha('mundri').devanagari).toBe('मुन्द्रि');
    expect(romanToAkkha('aama').devanagari).toBe('आम');
    expect(romanToAkkha('ki').devanagari).toBe('कि');
    expect(romanToAkkha('i').devanagari).toBe('इ');
    expect(romanToAkkha('ka').devanagari).toBe('क');
    expect(romanToAkkha('mik').devanagari).toBe('मिक');
  });
  it('keeps digits, punctuation and spaces', () => {
    expect(romanToAkkha('ka 1 |').devanagari).toBe('क १ ।');
  });
});
