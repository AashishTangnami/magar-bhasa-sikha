import { describe, it, expect } from 'vitest';
import { pickVoiceIndex, speak, isSpeechSupported } from './pronounce';

describe('pronunciation voice choice', () => {
  it('prefers a Nepali (Nepal) voice for Devanagari Magar text', () => {
    expect(pickVoiceIndex([{ lang: 'en-US' }, { lang: 'hi-IN' }, { lang: 'ne-NP' }])).toBe(2);
  });

  it('falls back to any Nepali voice, then Hindi', () => {
    expect(pickVoiceIndex([{ lang: 'en-GB' }, { lang: 'ne' }, { lang: 'hi-IN' }])).toBe(1);
    expect(pickVoiceIndex([{ lang: 'en-GB' }, { lang: 'hi_IN' }])).toBe(1);
    expect(pickVoiceIndex([{ lang: 'fr-FR' }, { lang: 'hi' }])).toBe(1);
  });

  it('returns -1 when no suitable voice exists', () => {
    expect(pickVoiceIndex([])).toBe(-1);
    expect(pickVoiceIndex([{ lang: 'en-US' }])).toBe(-1);
  });

  it('speak degrades gracefully where Web Speech is unavailable', () => {
    expect(isSpeechSupported()).toBe(false);
    expect(speak('झोर्ले')).toBe(false);
  });
});
