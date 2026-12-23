import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { VOICE_ENABLED, isSpeechSupported, speak } from '../utils/pronounce';

/**
 * Hear a word or phrase. Renders nothing where Web Speech is unavailable, so there is never a dead button.
 * `text` should be Devanagari: the device's Nepali voice reads it as the closest available approximation.
 */
export const PronounceButton: React.FC<{
  text: string;
  /** Accessible name, e.g. "Hear Jhorle" */
  label: string;
  /** Visible text next to the icon (omit for an icon-only 44px button) */
  caption?: string;
  className?: string;
}> = ({ text, label, caption, className = '' }) => {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => setSupported(VOICE_ENABLED && isSpeechSupported()), []);

  if (!supported) return null;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        if (speak(text, { onEnd: () => setSpeaking(false) })) setSpeaking(true);
      }}
      className={`min-h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-full font-semibold text-sm transition-colors ${
        caption ? 'px-4' : ''
      } ${speaking ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent hover:bg-accent hover:text-on-accent'} ${className}`}
    >
      <Volume2 className={`w-5 h-5 ${speaking ? 'motion-safe:animate-pulse' : ''}`} aria-hidden="true" />
      {caption && <span>{caption}</span>}
    </button>
  );
};
