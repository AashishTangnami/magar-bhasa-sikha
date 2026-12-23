import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { UserStats } from '../types';
import { NavTabId } from '../types/navbar';
import { JOURNEY_CHAPTERS } from '../data/journeyData';
import { CHAPTER_DONE, CHAPTER_LOCKED, CHAPTER_OPEN, computeChapterStates, currentChapterIndex } from '../utils/journey';
import { ChapterStory } from './ChapterStory';

/**
 * One S-bend of the winding trail between two chapter markers, drawn with two rounded borders.
 * `fromLeft` means the upper marker sits on the left edge; solid ink once the upper chapter is done.
 */
const TrailBend: React.FC<{ fromLeft: boolean; walked: boolean }> = ({ fromLeft, walked }) => {
  const stroke = walked ? 'border-accent-strong' : 'border-line-strong border-dashed';
  return (
    <div className="h-12 mx-7" aria-hidden="true">
      <div
        className={`h-1/2 w-1/2 border-b-2 ${stroke} ${
          fromLeft ? 'border-l-2 rounded-bl-3xl' : 'ml-auto border-r-2 rounded-br-3xl'
        }`}
      />
      <div
        className={`h-1/2 w-[calc(50%+2px)] border-t-2 -mt-[2px] ${stroke} ${
          fromLeft ? 'ml-[calc(50%-2px)] border-r-2 rounded-tr-3xl' : 'border-l-2 rounded-tl-3xl'
        }`}
      />
    </div>
  );
};

/** Heritage → Roots Path: nine chapters of history, language and letters, walked in order. */
export const RootsPath: React.FC<{
  userStats: UserStats;
  onSelectTab: (tab: NavTabId) => void;
  onReadChapter: (chapterId: string) => void;
}> = ({ userStats, onSelectTab, onReadChapter }) => {
  // Chapter states are written into one reused buffer (no allocation per render)
  const statesRef = useRef(new Uint8Array(JOURNEY_CHAPTERS.length));
  const states = useMemo(() => computeChapterStates(userStats, statesRef.current), [userStats]);
  const current = currentChapterIndex(states);
  const doneCount = states.reduce((n, s) => n + (s === CHAPTER_DONE ? 1 : 0), 0);
  const total = JOURNEY_CHAPTERS.length;
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeChapter = useCallback(() => setOpenIndex(null), []);
  const openChapter = openIndex === null ? null : JOURNEY_CHAPTERS[openIndex];

  const beginChapter = (index: number) => {
    const chapter = JOURNEY_CHAPTERS[index];
    onReadChapter(chapter.id);
    setOpenIndex(null);
    onSelectTab(chapter.tab);
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-heading font-semibold text-[2.25rem] leading-[1.05] text-ink">
          The Roots Path <span className="block mt-1 text-xl font-normal word-deva">जराको बाटो</span>
        </h1>
        <p className="mt-3 font-story text-lg text-ink-muted max-w-[42ch]">
          The history, words and letters of the Magar people, one chapter at a time.
        </p>
        <div
          className="relative mt-5 flex items-center gap-3"
          role="progressbar"
          aria-label="Roots Path progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={doneCount}
        >
          <div className="flex-1 h-1.5 rounded-full bg-parchment overflow-hidden">
            <div
              className="h-full rounded-full bg-accent-strong transition-[width] duration-500"
              style={{ width: `${(doneCount / total) * 100}%` }}
            />
          </div>
          <span className="text-sm font-semibold text-ink tabular-nums">
            {doneCount} / {total} chapters
          </span>
        </div>
      </header>

      <section aria-label="Roots Path" className="-mx-4 sm:mx-0 px-4 sm:px-6 py-8 sm:rounded-[2rem] bg-parchment">
        <ol>
          {JOURNEY_CHAPTERS.map((chapter, i) => {
            const state = states[i];
            const fromLeft = i % 2 === 0;
            const isCurrent = i === current;
            const locked = state === CHAPTER_LOCKED;

            const marker = (
              <span
                aria-hidden="true"
                className={`relative shrink-0 w-14 h-14 rounded-full flex items-center justify-center font-heading font-semibold text-lg transition-colors ${
                  state === CHAPTER_DONE
                    ? 'bg-jade text-surface-1'
                    : state === CHAPTER_OPEN
                    ? 'bg-accent text-on-accent ring-4 ring-accent-soft'
                    : 'bg-surface-1 text-ink-subtle border-2 border-dashed border-line-strong'
                }`}
              >
                {state === CHAPTER_DONE ? (
                  <Check className="w-6 h-6 stroke-[2.5]" />
                ) : locked ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  chapter.numeral
                )}
                {isCurrent && (
                  <span className="absolute inset-0 rounded-full ring-2 ring-accent motion-safe:animate-ping opacity-40" />
                )}
              </span>
            );

            const leaf = (
              <span
                className={`flex-1 min-w-0 rounded-2xl border bg-surface-1 p-4 text-left shadow-card ${
                  isCurrent ? 'border-accent-line' : 'border-line'
                }`}
              >
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  {isCurrent ? <span className="text-accent">You are here · </span> : null}
                  {chapter.numeral} · {chapter.era}
                </span>
                <span className="block mt-1.5 font-heading font-semibold text-xl leading-snug text-ink">
                  {chapter.title}
                </span>
                <span className="block text-sm word-deva">{chapter.titleNepali}</span>
                <span className="block mt-1.5 text-sm text-ink-muted leading-relaxed">
                  {locked ? `Finish chapter ${JOURNEY_CHAPTERS[i - 1].numeral} to unlock` : chapter.hook}
                </span>
              </span>
            );

            const rowClass = `w-full flex items-center gap-3 ${fromLeft ? '' : 'flex-row-reverse'}`;

            return (
              <li key={chapter.id} className="reveal">
                {locked ? (
                  <div role="group" className={`${rowClass} opacity-80`} aria-label={`Chapter ${chapter.numeral}, ${chapter.title}: locked`}>
                    {marker}
                    {leaf}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenIndex(i)}
                    aria-label={`Chapter ${chapter.numeral}, ${chapter.title}${state === CHAPTER_DONE ? ': completed' : isCurrent ? ': current chapter' : ''}`}
                    className={`${rowClass} group rounded-2xl`}
                  >
                    {marker}
                    {leaf}
                  </button>
                )}
                {i < JOURNEY_CHAPTERS.length - 1 && <TrailBend fromLeft={fromLeft} walked={state === CHAPTER_DONE} />}
              </li>
            );
          })}
        </ol>
        {current === -1 && (
          <p className="mt-8 text-center font-story italic text-lg text-ink">
            You have walked the whole path. Jhorle, and thank you for carrying the language forward.
          </p>
        )}
      </section>

      {openChapter && openIndex !== null && (
        <ChapterStory
          chapter={openChapter}
          index={openIndex}
          total={total}
          onClose={closeChapter}
          onBegin={() => beginChapter(openIndex)}
        />
      )}
    </div>
  );
};
