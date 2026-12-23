import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { JourneyChapter } from '../data/journeyData';
import { resolveSeal } from '../utils/journey';
import { VOICE_ENABLED, stopSpeaking } from '../utils/pronounce';
import { PronounceButton } from './PronounceButton';

/**
 * A chapter of the Roots Path as a manuscript leaf: the story, the words it teaches (each one can be heard),
 * and a bottom action bar in the thumb zone. Portalled so no transformed ancestor can trap the fixed layer.
 */
export const ChapterStory: React.FC<{
  chapter: JourneyChapter;
  index: number;
  total: number;
  onClose: () => void;
  onBegin: () => void;
}> = ({ chapter, index, total, onClose, onBegin }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = `chapter-title-${chapter.id}`;
  const seals = chapter.sealIds.map(resolveSeal).filter((w) => w !== undefined);
  const listenText = seals.length > 0 ? seals.map((w) => w.magarDeva).join('। ') : chapter.titleNepali;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      stopSpeaking();
      previous?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/55 backdrop-blur-[2px] animate-fade cursor-default"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full sm:max-w-xl h-[92dvh] sm:h-[86dvh] flex flex-col overflow-hidden rounded-t-[2rem] sm:rounded-[2rem] bg-surface-1 text-ink border border-line shadow-float animate-sheet sm:animate-pop focus:outline-none"
      >
        <div className="sm:hidden flex justify-center pt-2.5" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chapter"
          className="absolute top-3 right-3 z-10 min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-ink/5 transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 sm:px-10 pt-6 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-subtle pr-12">
            Chapter {chapter.numeral} of {total} · {chapter.era}
          </p>
          <h2 id={titleId} className="mt-3 font-heading font-semibold text-[2rem] leading-[1.1] text-ink">
            {chapter.title}
          </h2>
          <p className="mt-1 text-lg word-deva">{chapter.titleNepali}</p>

          <div className="deckle my-6" aria-hidden="true" />

          <div className="space-y-5 max-w-[62ch]">
            {chapter.story.map((para, i) => (
              <p
                key={i}
                className={`font-story text-[1.0625rem] text-ink ${
                  i === 0
                    ? 'first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-heading first-letter:text-[3.25rem] first-letter:leading-[0.85] first-letter:font-semibold first-letter:text-accent-strong'
                    : ''
                }`}
              >
                {para}
              </p>
            ))}
          </div>

          {seals.length > 0 && (
            <section aria-labelledby={`${titleId}-words`} className="mt-9">
              <h3 id={`${titleId}-words`} className="font-heading font-semibold text-xl text-ink">
                Words in this chapter <span className="text-base font-normal word-deva">यस अध्यायका शब्द</span>
              </h3>
              <ul className="mt-4 space-y-2.5">
                {seals.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-surface-0 p-3.5 pl-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-base word-primary break-words">{w.magarRoman}</div>
                      <div className="text-sm word-deva">{w.magarDeva}</div>
                      <div className="text-sm text-ink-muted">{w.english}</div>
                    </div>
                    <div className="font-akkha text-2xl word-akkha shrink-0" lang="mrr" title="Akkha Lipi">
                      {w.magarAkkha}
                    </div>
                    <PronounceButton text={w.magarDeva} label={`Hear ${w.magarRoman}`} className="shrink-0" />
                  </li>
                ))}
              </ul>
              {VOICE_ENABLED && (
                <p className="mt-3 text-xs text-ink-subtle">
                  Audio uses your device’s Nepali voice, so pronunciation is an approximation.
                </p>
              )}
            </section>
          )}
        </div>

        {/* Thumb zone: the chapter's actions sit at the bottom edge */}
        <div className="sticky bottom-0 border-t border-line bg-surface-1/95 backdrop-blur px-4 sm:px-10 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-3">
          <PronounceButton text={listenText} label="Hear this chapter's words" caption="Hear" />
          <button
            type="button"
            onClick={onBegin}
            className="flex-1 min-h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-accent text-on-accent font-semibold text-base hover:bg-accent-strong transition-colors"
          >
            {chapter.practiceLabel}
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <span className="sr-only">
          Chapter {index + 1} of {total}
        </span>
      </div>
    </div>,
    document.body
  );
};
