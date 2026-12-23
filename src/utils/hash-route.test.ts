import { describe, it, expect } from 'vitest';
import { parseHash, toHash, NAV_TAB_IDS, isNavTabId } from './hash-route';

describe('hash routing (deep links, back button, GitHub Pages safe)', () => {
  it('round-trips every tab', () => {
    for (const tab of NAV_TAB_IDS) {
      expect(parseHash(toHash(tab))).toBe(tab);
    }
  });

  it('formats as #/<tab>', () => {
    expect(toHash('words')).toBe('#/words');
    expect(toHash('home')).toBe('#/');
  });

  it('falls back to home for empty or unknown hashes', () => {
    expect(parseHash('')).toBe('home');
    expect(parseHash('#')).toBe('home');
    expect(parseHash('#/')).toBe('home');
    expect(parseHash('#/nope')).toBe('home');
    expect(parseHash('#main-content')).toBe('home');
  });

  it('tolerates case, missing slash and trailing slashes', () => {
    expect(parseHash('#/WORDS')).toBe('words');
    expect(parseHash('#sand')).toBe('sand');
    expect(parseHash('#/dialects/')).toBe('dialects');
  });

  it('validates tab ids', () => {
    expect(isNavTabId('clans')).toBe(true);
    expect(isNavTabId('toString')).toBe(false);
    expect(isNavTabId(42)).toBe(false);
  });
});
