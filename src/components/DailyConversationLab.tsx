import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, RotateCcw, UserRound, X } from 'lucide-react';
import { DialectId } from '../types';
import { DialogueOption, ConversationEvaluationResult } from '../types/conversations';
import { DIALECTS } from '../data/dialectData';
import { CONVERSATION_SCENARIOS } from '../data/conversationsData';
import { devaToAkkha } from '../utils/akkha-script';
import { stopSpeaking } from '../utils/pronounce';
import { shuffledOrder } from '../utils/shuffle';
import {
  INITIAL_CONVERSATION_PROGRESS,
  ConversationProgress,
  evaluateDialogueResponse,
  isScenarioCompleted,
  markScenarioCompleted,
  resetScenarioProgress,
} from '../utils/daily-conversations';
import { PronounceButton } from './PronounceButton';

const DIALECT_ORDER = ['dhut', 'kham', 'kaike'] as const;

const PRIMARY =
  'w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-accent text-on-accent font-semibold text-base hover:bg-accent-strong transition-colors';
const SECONDARY =
  'w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl border border-line-strong text-ink font-semibold text-base hover:bg-ink/5 transition-colors';

/** Learn → Dialogues: one person speaks, the learner picks a reply. Everything else waits until it is useful. */
export const DailyConversationLab: React.FC<{ activeDialect: DialectId }> = ({ activeDialect }) => {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [turnIndex, setTurnIndex] = useState(0);
  const [evaluation, setEvaluation] = useState<ConversationEvaluationResult | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [progress, setProgress] = useState<ConversationProgress>(INITIAL_CONVERSATION_PROGRESS);

  const scenario = CONVERSATION_SCENARIOS[scenarioIndex];
  const turn = scenario.turns[turnIndex];
  const line = turn.prompt.dialects[activeDialect];
  const speaker = turn.speaker.name.split(' (')[0];
  const hasNext = scenarioIndex + 1 < CONVERSATION_SCENARIOS.length;

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // The button just pressed often leaves the page: hand focus to what comes next, never to nothing
  const lineRef = useRef<HTMLElement>(null);
  const repliesRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<React.RefObject<HTMLElement | null> | null>(null);
  useEffect(() => {
    focusNext.current?.current?.focus();
    focusNext.current = null;
  });
  useEffect(() => {
    if (evaluation) noteRef.current?.scrollIntoView({ block: 'nearest' });
  }, [evaluation]);

  const openScenario = (index: number) => {
    setScenarioIndex(index);
    setTurnIndex(0);
    setEvaluation(null);
    setIsFinished(false);
  };

  const answer = (option: DialogueOption) => {
    if (evaluation) return;
    const { progress: next, result } = evaluateDialogueResponse(progress, turn, option.id);
    setProgress(next);
    setEvaluation(result);
  };

  const tryAgain = () => {
    focusNext.current = repliesRef;
    setEvaluation(null);
  };

  const goOn = () => {
    setEvaluation(null);
    if (turnIndex + 1 < scenario.turns.length) {
      focusNext.current = lineRef;
      setTurnIndex(turnIndex + 1);
    } else {
      focusNext.current = endRef;
      setProgress(markScenarioCompleted(progress, scenarioIndex));
      setIsFinished(true);
    }
  };

  const replay = () => {
    focusNext.current = lineRef;
    setProgress(resetScenarioProgress);
    openScenario(scenarioIndex);
  };

  return (
    <div id="daily-conversation-lab" className="space-y-6 pb-12">
      <nav aria-label="Dialogues" className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-parchment">
        {CONVERSATION_SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => openScenario(i)}
            aria-current={i === scenarioIndex ? 'true' : undefined}
            className={`min-h-14 flex flex-col items-center justify-center px-2 rounded-xl text-sm font-semibold transition-colors ${
              i === scenarioIndex ? 'bg-surface-1 dark:bg-ink/15 text-ink shadow-card' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <span className="text-xs font-normal">{`Day ${s.dayNumber}`}</span>{' '}
            <span className="inline-flex items-center gap-1.5">
              {s.shortTitle}
              {isScenarioCompleted(progress.completionMask, i) && <Check className="w-4 h-4 text-jade" aria-label="Finished" />}
            </span>
          </button>
        ))}
      </nav>

      <header>
        <h1 className="font-heading font-semibold text-[1.75rem] leading-tight text-ink">{scenario.title}</h1>
        {!isFinished && turnIndex === 0 && <p className="mt-2 text-base leading-relaxed text-ink-muted">{scenario.contextDesc}</p>}
      </header>

      {isFinished ? (
        <section ref={endRef} tabIndex={-1} aria-label="End of the dialogue" className="space-y-5 outline-none scroll-mt-20">
          <div className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">
            <h2 className="flex items-center gap-2 font-heading font-semibold text-xl text-ink">
              <Check className="w-5 h-5 text-jade" aria-hidden="true" />
              Day {scenario.dayNumber} finished
            </h2>
            <p className="mt-2 text-base leading-relaxed text-ink-muted">{scenario.culturalInsight}</p>
          </div>
          <div className="grid gap-2.5">
            {hasNext && (
              <button
                type="button"
                onClick={() => {
                  focusNext.current = lineRef;
                  openScenario(scenarioIndex + 1);
                }}
                className={PRIMARY}
              >
                Day {CONVERSATION_SCENARIOS[scenarioIndex + 1].dayNumber}: {CONVERSATION_SCENARIOS[scenarioIndex + 1].shortTitle}
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={replay} className={SECONDARY}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Talk again
            </button>
          </div>
        </section>
      ) : (
        <>
          <article
            ref={lineRef}
            tabIndex={-1}
            aria-label={`${speaker} says`}
            className="mr-4 sm:mr-12 rounded-[1.5rem] rounded-tl-md border border-line bg-surface-1 shadow-card p-5 outline-none scroll-mt-20"
          >
            <div className="flex items-center gap-2.5 text-sm text-ink-muted">
              <span className="w-8 h-8 rounded-full bg-parchment text-accent-strong flex items-center justify-center shrink-0" aria-hidden="true">
                <UserRound className="w-4 h-4" />
              </span>
              <span className="font-semibold">{speaker}</span>
              {scenario.turns.length > 1 && (
                <span className="ml-auto tabular-nums">
                  {turnIndex + 1} of {scenario.turns.length}
                </span>
              )}
              <PronounceButton text={line.devanagari} label={`Hear ${speaker}`} />
            </div>
            <p className="mt-3 font-heading text-xl leading-snug word-primary">{line.roman}</p>
            <p className="mt-1.5 font-akkha text-lg leading-relaxed word-akkha" lang="mrr">
              {devaToAkkha(line.devanagari)}
            </p>
            <p className="mt-3 text-base text-ink-muted">{turn.prompt.english}</p>

            <details key={turn.id} className="group mt-2 -mb-2">
              <summary className="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                Devanagari and other dialects
                <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="pt-1 pb-3 space-y-3">
                <div>
                  <dt className="text-xs text-ink-subtle">Devanagari</dt>
                  <dd className="text-base word-deva">{line.devanagari}</dd>
                </div>
                {DIALECT_ORDER.map((d) =>
                  d === activeDialect ? null : (
                    <div key={d}>
                      <dt className="text-xs text-ink-subtle">{DIALECTS[d].name.replace('Magar ', '').split(' (')[0]}</dt>
                      <dd className="text-base word-primary">{turn.prompt.dialects[d].roman}</dd>
                    </div>
                  )
                )}
              </dl>
            </details>
          </article>

          <div ref={repliesRef} tabIndex={-1} role="group" aria-label="Your reply" className="space-y-2.5 outline-none scroll-mt-20">
            {!evaluation && <p className="text-sm font-semibold text-ink">How do you answer?</p>}
            {Array.from(shuffledOrder(turn.options.length, turn.id), (at) => {
              const option = turn.options[at];
              const chosen = evaluation?.selectedOption.id === option.id;
              if (evaluation && !chosen) return null;
              const reply = option.dialects[activeDialect];
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => answer(option)}
                  aria-disabled={chosen || undefined}
                  className={`block text-left rounded-2xl border p-4 transition-colors ${
                    chosen
                      ? 'ml-4 sm:ml-12 w-[calc(100%-1rem)] sm:w-[calc(100%-3rem)] rounded-tr-md border-accent-line bg-accent-soft cursor-default'
                      : 'w-full border-line bg-surface-1 hover:border-line-strong'
                  }`}
                >
                  <span className="block font-semibold text-base word-primary">{reply.roman}</span>
                  {chosen && (
                    <span className="block mt-1 font-akkha text-lg leading-relaxed word-akkha" lang="mrr">
                      {devaToAkkha(reply.devanagari)}
                    </span>
                  )}
                  <span className="block mt-1 text-sm text-ink-muted">{option.english}</span>
                </button>
              );
            })}
          </div>

          {/* Always in the page, so screen readers announce the note when it fills */}
          <div ref={noteRef} className="scroll-mb-32">
            <div role="status">
              {evaluation && (
                <>
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    {evaluation.isCorrect ? (
                      <Check className="w-5 h-5 text-jade" aria-hidden="true" />
                    ) : (
                      <X className="w-5 h-5 text-accent" aria-hidden="true" />
                    )}
                    {evaluation.isCorrect ? 'A respectful reply' : 'That would sound rude'}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{evaluation.explanation}</p>
                </>
              )}
            </div>
            {evaluation && (
              <button type="button" onClick={evaluation.isCorrect ? goOn : tryAgain} className={`mt-4 ${PRIMARY}`}>
                {evaluation.isCorrect ? 'Continue' : 'Try another reply'}
                {evaluation.isCorrect ? (
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
