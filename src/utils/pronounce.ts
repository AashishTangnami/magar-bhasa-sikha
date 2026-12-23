/**
 * Pronunciation through the device's Web Speech voices. There is no Magar voice on any
 * platform, so Devanagari Magar text is read by a Nepali voice (then Hindi) as the closest approximation.
 */
/**
 * Voice is deferred until real recordings from Magar speakers are available (user decision 2026-10-13).
 * Flip to true to bring back the device-voice approximation everywhere PronounceButton is used.
 */
export const VOICE_ENABLED = false;

export interface VoiceLike {
  readonly lang: string;
}

/** Best voice for Devanagari Magar text: ne-NP, any ne, hi-IN, any hi; -1 when none fits. */
export function pickVoiceIndex(voices: ArrayLike<VoiceLike>): number {
  let nepali = -1;
  let hindiIndia = -1;
  let hindi = -1;
  for (let i = 0; i < voices.length; i++) {
    const lang = voices[i].lang.toLowerCase().replace('_', '-');
    if (lang === 'ne-np') return i;
    if (nepali < 0 && (lang === 'ne' || lang.startsWith('ne-'))) nepali = i;
    else if (hindiIndia < 0 && lang === 'hi-in') hindiIndia = i;
    else if (hindi < 0 && (lang === 'hi' || lang.startsWith('hi-'))) hindi = i;
  }
  if (nepali >= 0) return nepali;
  return hindiIndia >= 0 ? hindiIndia : hindi;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/** Speaks `text`, replacing anything already playing. Returns false when speech is unavailable. */
export function speak(text: string, options: { rate?: number; onEnd?: () => void } = {}): boolean {
  if (!isSpeechSupported() || !text) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const index = pickVoiceIndex(voices);
  if (index >= 0) utterance.voice = voices[index];
  utterance.lang = index >= 0 ? voices[index].lang : 'ne-NP';
  utterance.rate = options.rate ?? 0.85;
  if (options.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }
  synth.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}
