import { describe, it, expect } from 'vitest';
import {
  buildCommandIndex,
  queryCommandIndex,
  describeCommand,
  COMMAND_KIND_MODULE,
  COMMAND_KIND_WORD,
  COMMAND_RESULT_LIMIT,
} from './command-index';
import { WIKIBOOKS_MAGAR_VOCABULARY } from '../data/wikibooksVocabulary';

const index = buildCommandIndex();
const out = new Uint32Array(COMMAND_RESULT_LIMIT);

const titles = (n: number) => Array.from(out.subarray(0, n), (i) => describeCommand(index, i).title);

describe('command palette index (SoA, prebuilt once)', () => {
  it('stores records as flat typed arrays', () => {
    expect(index.kinds).toBeInstanceOf(Uint8Array);
    expect(index.targets).toBeInstanceOf(Uint8Array);
    expect(index.refs).toBeInstanceOf(Uint16Array);
    expect(index.haystack.length).toBe(index.kinds.length);
    expect(index.kinds.length).toBeGreaterThan(WIKIBOOKS_MAGAR_VOCABULARY.length);
  });

  it('lists modules first when the query is empty', () => {
    const n = queryCommandIndex(index, '', out);
    expect(n).toBeGreaterThan(0);
    expect(index.kinds[out[0]]).toBe(COMMAND_KIND_MODULE);
  });

  it('finds a module by English and Nepali label', () => {
    let n = queryCommandIndex(index, 'vocab', out);
    expect(titles(n)).toContain('Word library');
    n = queryCommandIndex(index, 'शब्दावली', out);
    expect(titles(n)).toContain('Word library');
    n = queryCommandIndex(index, 'courtyard', out);
    expect(titles(n)).toContain('Scenes');
  });

  it('finds a vocabulary word by English, Roman and Devanagari forms', () => {
    const word = WIKIBOOKS_MAGAR_VOCABULARY[0];
    for (const q of [word.english, word.magarRoman, word.magarDeva]) {
      const n = queryCommandIndex(index, q, out);
      const hit = Array.from(out.subarray(0, n)).some(
        (i) => index.kinds[i] === COMMAND_KIND_WORD && index.refs[i] === 0
      );
      expect(hit, q).toBe(true);
    }
  });

  it('caps results and reuses the same mask buffer', () => {
    const mask = index.mask;
    const n = queryCommandIndex(index, 'a', out);
    expect(n).toBeLessThanOrEqual(COMMAND_RESULT_LIMIT);
    queryCommandIndex(index, 'b', out);
    expect(index.mask).toBe(mask);
  });

  it('word results open the vocabulary module', () => {
    const n = queryCommandIndex(index, WIKIBOOKS_MAGAR_VOCABULARY[0].english, out);
    for (let i = 0; i < n; i++) {
      const d = describeCommand(index, out[i]);
      if (index.kinds[out[i]] === COMMAND_KIND_WORD) expect(d.tab).toBe('words');
    }
  });
});
