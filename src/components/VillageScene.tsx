import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Amphora,
  ArrowLeft,
  ArrowRight,
  Check,
  Coins,
  Crown,
  Ear,
  Eye,
  Hand,
  MoonStar,
  Music,
  PawPrint,
  Shirt,
  Droplets,
  Flame,
  House,
  PenLine,
  Moon,
  Mountain,
  RotateCcw,
  Soup,
  Sun,
  UserRound,
  Waves,
  X,
} from 'lucide-react';
import { DialectId } from '../types';
import { SCENES, UPCOMING_SCENES, LearningScene, SceneHotspot, SceneExercise } from '../data/scenes';
import { CONVERSATION_SCENARIOS } from '../data/conversationsData';
import { ATTIRE_HERITAGE, DANCE_HERITAGE, FESTIVAL_HERITAGE } from '../data/heritageData';
import { FOLKLORE_STORIES } from '../data/folkloreData';
import { DIALECTS } from '../data/dialectData';
import { resolveSeal } from '../utils/journey';
import {
  createFoundMask,
  currentSceneIndex,
  exchangeReplyText,
  exerciseAnswer,
  fillWord,
  nextSceneIndex,
  firstRoman,
  foundCount,
  markFound,
  splitFillSentence,
} from '../utils/scene-engine';
import { devaToAkkha } from '../utils/akkha-script';
import { SCENE_POSTERS } from '../constants/scenePosters';
import { DayPart, dayPartAt } from '../world/daylight';
import type { SetId } from '../world/sets';
import { shortDialectName } from './AppShell';
import { StagePin, WorldStage } from './WorldStage';

/** The light each scene is told in, and who the learner turns to in the Talk step (a stage anchor). */
const STAGING: Record<string, { set: SetId; part: DayPart; speaker: string }> = {
  'scene-morning': { set: 'scene-morning', part: 'dawn', speaker: 'father' },
  'scene-maghe': { set: 'scene-maghe', part: 'dusk', speaker: 'father' },
  'scene-sorathi': { set: 'scene-sorathi', part: 'night', speaker: 'dancer' },
  'scene-bazaar': { set: 'scene-bazaar', part: 'day', speaker: 'seller' },
};

/** Akkha for a word's first Devanagari form */
const wordAkkha = (deva: string): string => devaToAkkha(deva.split('/')[0].trim());

type Step = 'discover' | 'talk' | 'practice' | 'keepsake';
const STEPS: readonly { id: Step; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'talk', label: 'Talk' },
  { id: 'practice', label: 'Practice' },
  { id: 'keepsake', label: 'Keepsake' },
];

const ICONS: Record<SceneHotspot['icon'], React.FC<{ className?: string }>> = {
  Sun,
  Mountain,
  House,
  Flame,
  Droplets,
  UserRound,
  Moon,
  Waves,
  Soup,
  Music,
  Hand,
  Ear,
  Crown,
  MoonStar,
  Eye,
  Amphora,
  Shirt,
  PawPrint,
  Coins,
};

/** 'Water (Spring / River)' → 'Water' */
const shortEnglish = (english: string): string => english.split(/[/(]/)[0].trim();

/** Primary action pinned in the thumb zone, just above the dock */
const ThumbAction: React.FC<{ onClick: () => void; disabled?: boolean; children: React.ReactNode }> = ({
  onClick,
  disabled,
  children,
}) => (
  <div className="sticky z-20 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] -mx-2 px-2 py-2 rounded-2xl bg-surface-0/95 backdrop-blur">
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-accent text-on-accent font-semibold text-base hover:bg-accent-strong transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  </div>
);

const Feedback: React.FC<{ ok: boolean; title: string; children?: React.ReactNode }> = ({ ok, title, children }) => (
  <div
    role="status"
    className={`rounded-2xl border p-4 ${ok ? 'border-jade/40 bg-surface-1' : 'border-accent-line bg-accent-soft'}`}
  >
    <div className="flex items-center gap-2 font-semibold text-ink">
      <span
        className={`inline-flex w-6 h-6 rounded-full items-center justify-center ${
          ok ? 'bg-jade text-surface-1' : 'bg-accent text-on-accent'
        }`}
        aria-hidden="true"
      >
        {ok ? <Check className="w-4 h-4 stroke-[3]" /> : <X className="w-4 h-4 stroke-[3]" />}
      </span>
      {title}
    </div>
    {children && <div className="mt-2 text-sm text-ink-muted leading-relaxed">{children}</div>}
  </div>
);

/** Text kept with a keepsake, from the archive it comes from. */
const keepsakeText = (source: LearningScene['keepsake']['source']): string | undefined => {
  switch (source.type) {
    case 'attire':
      return ATTIRE_HERITAGE.find((a) => a.id === source.id)?.symbolism;
    case 'festival':
      return FESTIVAL_HERITAGE.find((f) => f.id === source.id)?.significance;
    case 'dance':
      return DANCE_HERITAGE.find((d) => d.id === source.id)?.culturalSignificance;
    case 'scenario':
      return CONVERSATION_SCENARIOS.find((c) => c.id === source.id)?.culturalInsight;
  }
};

/** Verse i's correct meaning plus the story's other verses, rotated so the answer moves. */
const verseOptions = (count: number, i: number): number[] => {
  const out: number[] = [];
  for (let k = 0; k < count; k++) out.push((i + k + (i % 2)) % count);
  return out;
};

/** One scene, run step by step. Keyed by scene id so switching scenes starts fresh. */
const SceneRunner: React.FC<{
  scene: LearningScene;
  activeDialect: DialectId;
  isCompleted: boolean;
  onComplete: (sceneId: string) => void;
  onMeetWord: (key: string) => void;
  onAnswerWord: (key: string, correct: boolean) => void;
  /** Back to the village */
  onLeave: () => void;
  /** Offered on the keepsake when another scene follows */
  nextScene?: { title: string; open: () => void };
}> = ({ scene, activeDialect, isCompleted, onComplete, onMeetWord, onAnswerWord, onLeave, nextScene }) => {
  const staging = STAGING[scene.id];
  const scenario = scene.conversationId
    ? CONVERSATION_SCENARIOS.find((s) => s.id === scene.conversationId)
    : undefined;
  const exchanges = scene.exchanges ?? [];
  const story = scene.verseStoryId ? FOLKLORE_STORIES.find((f) => f.id === scene.verseStoryId) : undefined;
  const keepsakeNote = keepsakeText(scene.keepsake.source);
  const dialectName = shortDialectName((DIALECTS[activeDialect] || DIALECTS.dhut).name);
  const iconByVocab = useMemo(() => {
    const map = new Map<string, SceneHotspot['icon']>();
    for (const h of scene.hotspots) map.set(h.vocabId, h.icon);
    return map;
  }, [scene]);

  const [step, setStep] = useState<Step>('discover');

  // Keep the stage at the top of the screen so the panel below it (and its thumb action) stays in view
  const stageRef = useRef<HTMLDivElement>(null);
  const bringStageUp = () => {
    const el = stageRef.current;
    if (!el || el.getBoundingClientRect().top < 120) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  };
  const shownStep = useRef<Step>(step);
  useEffect(() => {
    // Only on a real step change (StrictMode re-runs effects on mount)
    if (shownStep.current === step) return;
    shownStep.current = step;
    bringStageUp();
  }, [step]);

  // Discover: found mask is a reused byte buffer; `found` mirrors its count for rendering
  const maskRef = useRef(createFoundMask(scene.hotspots.length));
  const [found, setFound] = useState(0);
  const [openHotspot, setOpenHotspot] = useState<number | null>(null);

  // Talk
  const [turnIndex, setTurnIndex] = useState(0);
  const [replyId, setReplyId] = useState<string | null>(null);

  // Practice
  const [exIndex, setExIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);

  const discoverAll = found === scene.hotspots.length;
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const exercise: SceneExercise | undefined = scene.exercises[exIndex];

  const restart = () => {
    maskRef.current.fill(0);
    setFound(0);
    setOpenHotspot(null);
    setTurnIndex(0);
    setReplyId(null);
    setExIndex(0);
    setPicked(null);
    setFirstTryCorrect(0);
    setStep('discover');
  };

  /** One answer: counted here, and remembered by the family for later */
  const settle = (right: boolean) => {
    if (!exercise) return;
    onAnswerWord(exercise.vocabId, right);
    if (right) setFirstTryCorrect((n) => n + 1);
  };

  const tapHotspot = (i: number) => {
    if (step === 'discover') {
      if (markFound(maskRef.current, i)) setFound(foundCount(maskRef.current));
      setOpenHotspot(i);
      onMeetWord(scene.hotspots[i].vocabId);
      bringStageUp();
      return;
    }
    if (step === 'practice' && exercise?.kind === 'find' && picked === null) {
      const id = scene.hotspots[i].id;
      setPicked(id);
      settle(id === exerciseAnswer(exercise));
    }
  };

  const pickOption = (vocabId: string) => {
    if (!exercise || picked !== null) return;
    setPicked(vocabId);
    settle(vocabId === exerciseAnswer(exercise));
  };

  const nextExercise = () => {
    setPicked(null);
    if (exIndex + 1 < scene.exercises.length) {
      setExIndex(exIndex + 1);
      return;
    }
    setStep('keepsake');
    if (!isCompleted) onComplete(scene.id);
  };

  const hotspotsActive = step === 'discover' || (step === 'practice' && exercise?.kind === 'find');

  const pins: StagePin[] = !hotspotsActive
    ? []
    : scene.hotspots.map((h, i) => {
        const isFound = maskRef.current[i] === 1;
        const word = firstRoman(resolveSeal(h.vocabId)!);
        const isAnswer = picked !== null && exercise?.kind === 'find' && h.id === exerciseAnswer(exercise);
        const discovering = step === 'discover';
        return {
          id: h.id,
          x: h.x,
          y: h.y,
          label: !discovering ? `Choose ${h.object}` : isFound ? `${word}: ${h.object}` : `Discover ${h.object}`,
          caption: discovering && isFound ? word : undefined,
          state: !discovering ? (isAnswer ? 'answer' : 'new') : openHotspot === i ? 'open' : isFound ? 'met' : 'new',
          onSelect: () => tapHotspot(i),
        };
      });

  // The camera walks up to what was tapped, to the person speaking, and to a found answer
  const focus =
    step === 'discover' && openHotspot !== null
      ? scene.hotspots[openHotspot].id
      : step === 'talk'
      ? staging.speaker
      : step === 'practice' && exercise?.kind === 'find' && picked !== null
      ? exerciseAnswer(exercise)
      : null;

  /* ---------------------------------------------------------------- */
  /* Step panels                                                       */
  /* ---------------------------------------------------------------- */

  const discoverPanel = () => {
    const h = openHotspot === null ? null : scene.hotspots[openHotspot];
    const w = h ? resolveSeal(h.vocabId) : undefined;
    return (
      <div className="space-y-4">
        {h && w ? (
          <article aria-live="polite" className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">{h.object}</p>
                <h3 className="mt-1 font-heading font-semibold text-3xl word-primary break-words">{w.magarRoman}</h3>
                <p className="text-lg word-deva">{w.magarDeva}</p>
                <p className="mt-1 text-base text-ink">{w.english}</p>
              </div>
              <span className="font-akkha text-4xl word-akkha leading-snug shrink-0" lang="mrr" title="Akkha Lipi">
                {wordAkkha(w.magarDeva)}
              </span>
            </div>
            <div className="dhaka my-4 rounded-sm" aria-hidden="true" />
            <p className="font-story italic text-base text-ink-muted">{h.note}</p>
          </article>
        ) : (
          <p className="font-story text-[1.0625rem] text-ink leading-relaxed">{scene.intro}</p>
        )}
        <p className="text-sm text-ink-muted" aria-live="polite">
          {discoverAll
            ? 'You found everything in the scene.'
            : `Tap the circles in the scene. ${found} of ${scene.hotspots.length} found.`}
        </p>
        <ThumbAction onClick={() => setStep('talk')} disabled={!discoverAll}>
          {discoverAll ? scene.discoverDoneLabel : `Find ${scene.hotspots.length - found} more`}
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </ThumbAction>
      </div>
    );
  };

  const exchangePanel = () => {
    const ex = exchanges[turnIndex];
    const line = resolveSeal(ex.lineVocabId)!.exampleSentence!;
    const options = ex.replies;
    const reply = replyId ? options.find((r) => r.vocabId === replyId) : undefined;
    const lastTurn = turnIndex + 1 >= exchanges.length;
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">
          {turnIndex + 1} of {exchanges.length} · Choose the reply that fits.
        </p>
        <article className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-parchment text-accent-strong flex items-center justify-center shrink-0" aria-hidden="true">
              <UserRound className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="font-heading font-semibold text-lg text-ink leading-tight">{ex.speaker}</p>
              <p className="text-xs text-ink-subtle">{ex.role}</p>
            </div>
          </div>
          <p className="mt-4 font-heading text-2xl leading-snug word-primary">{line.magar}</p>
          <p className="mt-1 text-base word-deva">{line.deva}</p>
          <p className="mt-1 font-akkha text-xl word-akkha" lang="mrr">
            {devaToAkkha(line.deva)}
          </p>
          <p className="mt-2 font-story italic text-ink-muted">“{line.english}”</p>
        </article>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-ink mb-2">How do you answer?</legend>
          {options.map((r) => {
            const text = exchangeReplyText(resolveSeal(r.vocabId)!);
            const chosen = r.vocabId === replyId;
            return (
              <button
                key={r.vocabId}
                type="button"
                onClick={() => setReplyId(r.vocabId)}
                disabled={reply?.fits}
                aria-pressed={chosen}
                className={`w-full min-h-14 text-left rounded-2xl border p-4 transition-colors ${
                  chosen ? 'border-accent bg-accent-soft' : 'border-line bg-surface-1 hover:border-line-strong'
                }`}
              >
                <span className="block font-semibold text-base word-primary">{text.roman}</span>
                <span className="block text-sm word-deva">{text.deva}</span>
                <span className="block mt-0.5 text-sm text-ink-muted">{text.english}</span>
              </button>
            );
          })}
        </fieldset>

        {reply && (
          <Feedback ok={reply.fits} title={reply.fits ? 'That fits' : 'Not quite'}>
            {reply.fits ? `“${line.english}” — and you answered in Magar.` : reply.why}
          </Feedback>
        )}

        {reply?.fits ? (
          <ThumbAction
            onClick={() => {
              setReplyId(null);
              if (lastTurn) setStep('practice');
              else setTurnIndex(turnIndex + 1);
            }}
          >
            {lastTurn ? 'Practise the words' : 'Continue'}
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ThumbAction>
        ) : reply ? (
          <ThumbAction onClick={() => setReplyId(null)}>
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            Try another reply
          </ThumbAction>
        ) : null}
      </div>
    );
  };

  const versePanel = () => {
    if (!story) return null;
    const verses = story.verses;
    const verse = verses[turnIndex];
    const picked = replyId === null ? null : Number(replyId);
    const right = picked === turnIndex;
    const lastTurn = turnIndex + 1 >= verses.length;
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">
          Verse {turnIndex + 1} of {verses.length} · {story.title.split(' (')[0]}
        </p>
        <article className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">
          <p className="font-akkha text-2xl leading-relaxed word-akkha" lang="mrr">
            {verse.akkhaText}
          </p>
          <p className="mt-3 font-heading text-xl leading-snug word-primary">{verse.transliteration}</p>
          <p className="mt-1 text-base word-deva">{verse.devanagariText}</p>
        </article>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-ink mb-2">What does the chorus sing?</legend>
          {verseOptions(verses.length, turnIndex).map((v) => {
            const chosen = picked === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setReplyId(String(v))}
                disabled={right}
                aria-pressed={chosen}
                className={`w-full min-h-14 text-left rounded-2xl border p-4 font-story text-base text-ink transition-colors ${
                  chosen ? 'border-accent bg-accent-soft' : 'border-line bg-surface-1 hover:border-line-strong'
                }`}
              >
                {verses[v].englishText}
              </button>
            );
          })}
        </fieldset>

        {picked !== null && (
          <Feedback ok={right} title={right ? 'You understood the verse' : 'That is another verse'}>
            {right ? verse.shamanicNote : 'Look again at the words in the line, then choose once more.'}
          </Feedback>
        )}

        {right ? (
          <ThumbAction
            onClick={() => {
              setReplyId(null);
              if (lastTurn) setStep('practice');
              else setTurnIndex(turnIndex + 1);
            }}
          >
            {lastTurn ? 'Practise the words' : 'Next verse'}
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ThumbAction>
        ) : picked !== null ? (
          <ThumbAction onClick={() => setReplyId(null)}>
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            Choose again
          </ThumbAction>
        ) : null}
      </div>
    );
  };

  const talkPanel = () => {
    if (story) return versePanel();
    if (!scenario) return exchangePanel();
    const turn = scenario.turns[turnIndex];
    const line = turn.prompt.dialects[activeDialect];
    // Respectful reply is not always first
    const options = turnIndex % 2 === 0 ? [...turn.options].reverse() : turn.options;
    const reply = replyId ? turn.options.find((o) => o.id === replyId) : undefined;
    const lastTurn = turnIndex + 1 >= scenario.turns.length;
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">
          {scenario.culturalInsight.split('. ')[0]}. Speaking {dialectName}.
        </p>
        <article className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-parchment text-accent-strong flex items-center justify-center shrink-0" aria-hidden="true">
              <UserRound className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="font-heading font-semibold text-lg text-ink leading-tight">{turn.speaker.name.split(' (')[0]}</p>
              <p className="text-xs text-ink-subtle">{turn.speaker.role.split(' • ')[0]}</p>
            </div>
          </div>
          <p className="mt-4 font-heading text-xl leading-snug word-primary">{line.roman}</p>
          <p className="mt-1 text-base word-deva">{line.devanagari}</p>
          <p className="mt-1 font-akkha text-xl word-akkha" lang="mrr">
            {devaToAkkha(line.devanagari)}
          </p>
          <p className="mt-2 font-story italic text-ink-muted">“{turn.prompt.english}”</p>
        </article>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-ink mb-2">How do you answer?</legend>
          {options.map((o) => {
            const chosen = o.id === replyId;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setReplyId(o.id)}
                disabled={reply?.isCulturallyAppropriate}
                aria-pressed={chosen}
                className={`w-full min-h-14 text-left rounded-2xl border p-4 transition-colors ${
                  chosen ? 'border-accent bg-accent-soft' : 'border-line bg-surface-1 hover:border-line-strong'
                }`}
              >
                <span className="block font-semibold text-base word-primary">{o.dialects[activeDialect].roman}</span>
                <span className="block mt-0.5 text-sm text-ink-muted">{o.english}</span>
              </button>
            );
          })}
        </fieldset>

        {reply && (
          <Feedback ok={reply.isCulturallyAppropriate} title={reply.isCulturallyAppropriate ? 'The way of the hearth' : 'Not the way of the hearth'}>
            {reply.culturalNuance}
          </Feedback>
        )}

        {reply?.isCulturallyAppropriate ? (
          <ThumbAction
            onClick={() => {
              setReplyId(null);
              if (lastTurn) setStep('practice');
              else setTurnIndex(turnIndex + 1);
            }}
          >
            {lastTurn ? 'Practise the words' : 'Continue'}
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ThumbAction>
        ) : reply ? (
          <ThumbAction onClick={() => setReplyId(null)}>
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            Try another reply
          </ThumbAction>
        ) : null}
      </div>
    );
  };

  const practicePanel = () => {
    if (!exercise) return null;
    const target = resolveSeal(exercise.vocabId)!;
    const answer = exerciseAnswer(exercise);
    const done = picked !== null;
    const correct = picked === answer;

    let prompt: React.ReactNode;
    if (exercise.kind === 'find') {
      prompt = (
        <>
          <p className="text-sm font-semibold text-ink-muted">Tap it in the scene</p>
          <p className="mt-1 font-heading font-semibold text-3xl word-primary">{firstRoman(target)}</p>
          <p className="text-lg word-deva">{target.magarDeva.split('/')[0].trim()}</p>
        </>
      );
    } else if (exercise.kind === 'meaning') {
      prompt = (
        <>
          <p className="text-sm font-semibold text-ink-muted">What does this mean?</p>
          <p className="mt-1 font-heading font-semibold text-3xl word-primary">{firstRoman(target)}</p>
          <p className="text-lg word-deva">{target.magarDeva.split('/')[0].trim()}</p>
        </>
      );
    } else if (exercise.kind === 'akkha') {
      prompt = (
        <>
          <p className="text-sm font-semibold text-ink-muted">Which word is written in Akkha Lipi?</p>
          <p className="mt-2 font-akkha text-6xl word-akkha leading-tight" lang="mrr">
            {wordAkkha(target.magarDeva)}
          </p>
        </>
      );
    } else {
      const [before, after] = splitFillSentence(target) ?? ['', ''];
      prompt = (
        <>
          <p className="text-sm font-semibold text-ink-muted">Complete the sentence</p>
          <p className="mt-2 font-heading text-2xl text-ink">
            {before}
            <span className="inline-block min-w-16 border-b-2 border-accent mx-1 text-center text-accent">
              {done ? fillWord(target) : ' '}
            </span>
            {after}
          </p>
          <p className="mt-1 font-story italic text-ink-muted">“{target.exampleSentence?.english}”</p>
        </>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm text-ink-muted">
          <span>
            Task {exIndex + 1} of {scene.exercises.length}
          </span>
          <span className="tabular-nums">{firstTryCorrect} right first time</span>
        </div>
        <article className="rounded-[1.5rem] border border-line bg-surface-1 shadow-card p-5">{prompt}</article>

        {exercise.kind !== 'find' && (
          <div className="grid gap-2.5" role="group" aria-label="Answers">
            {exercise.options.map((id) => {
              const w = resolveSeal(id)!;
              const Icon = ICONS[iconByVocab.get(id) ?? 'Sun'];
              const isAnswer = id === answer;
              const isPicked = id === picked;
              const state = done && isAnswer ? 'border-jade bg-surface-1' : done && isPicked ? 'border-accent bg-accent-soft' : 'border-line bg-surface-1 hover:border-line-strong';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pickOption(id)}
                  disabled={done}
                  className={`w-full min-h-14 flex items-center gap-3 rounded-2xl border-2 px-4 text-left transition-colors ${state}`}
                >
                  {exercise.kind === 'meaning' ? (
                    <>
                      <span className="w-10 h-10 rounded-xl bg-parchment text-accent-strong flex items-center justify-center shrink-0" aria-hidden="true">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="flex-1 font-semibold text-base text-ink">{shortEnglish(w.english)}</span>
                    </>
                  ) : (
                    <span className="flex-1">
                      <span className="font-semibold text-lg word-primary">{firstRoman(w)}</span>{' '}
                      <span className="text-sm word-deva">{w.magarDeva.split('/')[0].trim()}</span>
                    </span>
                  )}
                  {done && isAnswer && <Check className="w-5 h-5 text-jade shrink-0" aria-label="Correct answer" />}
                  {done && isPicked && !isAnswer && <X className="w-5 h-5 text-accent shrink-0" aria-label="Your answer" />}
                </button>
              );
            })}
          </div>
        )}

        {done && (
          <Feedback ok={correct} title={correct ? 'Correct' : 'Not quite'}>
            {firstRoman(target)} means “{shortEnglish(target.english).toLowerCase()}”.
            {!correct && exercise.kind === 'find' && ' It is highlighted in the scene.'}
          </Feedback>
        )}
        {done && (
          <ThumbAction onClick={nextExercise}>
            {exIndex + 1 < scene.exercises.length ? 'Next task' : 'Receive your keepsake'}
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </ThumbAction>
        )}
      </div>
    );
  };

  const keepsakePanel = () => (
    <div className="space-y-5">
      <article className="rounded-[1.75rem] border border-line bg-surface-1 shadow-card overflow-hidden">
        <div className="bg-parchment px-5 py-6 space-y-1.5" aria-hidden="true">
          <div className="dhaka rounded-sm" />
          <div className="dhaka rounded-sm" style={{ transform: 'scaleX(-1)' }} />
          <div className="dhaka rounded-sm" />
        </div>
        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">Keepsake · Scene {scene.number}</p>
          <h3 className="mt-1 font-heading font-semibold text-2xl text-ink">{scene.keepsake.title}</h3>
          <p className="mt-2 font-story text-[1.0625rem] text-ink">{scene.keepsake.line}</p>
          {keepsakeNote && <p className="mt-3 font-story italic text-ink-muted">{keepsakeNote}</p>}
          <p className="mt-4 text-sm text-ink-muted">
            {firstTryCorrect} of {scene.exercises.length} tasks right first time · {scene.hotspots.length} words met
          </p>
        </div>
      </article>

      <div className="grid gap-2.5">
        {nextScene && (
          <button
            type="button"
            onClick={nextScene.open}
            className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-4 rounded-2xl bg-accent text-on-accent font-semibold text-base hover:bg-accent-strong transition-colors"
          >
            Next scene: {nextScene.title}
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onLeave}
          className={`w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-2xl font-semibold text-base transition-colors ${
            nextScene ? 'border border-line-strong text-ink hover:bg-ink/5' : 'bg-accent text-on-accent hover:bg-accent-strong'
          }`}
        >
          Back to the village
        </button>
        <button
          type="button"
          onClick={restart}
          className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-2xl border border-line-strong text-ink font-semibold text-base hover:bg-ink/5 transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Walk the scene again
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Scene title */}
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
          Scene {scene.number} · {scene.setting}
          {isCompleted && <span className="text-accent"> · Completed</span>}
        </p>
        <h2 className="mt-1.5 font-heading font-semibold text-[2rem] leading-[1.1] text-ink">
          {scene.title} <span className="block text-lg font-normal word-deva">{scene.titleNepali}</span>
        </h2>
        <div className="dhaka mt-4 rounded-sm" aria-hidden="true" />
      </header>

      {/* Step rail: text labels plus a bar, never colour alone */}
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Scene steps">
        {STEPS.map((s, i) => (
          <li key={s.id} aria-current={i === stepIndex ? 'step' : undefined}>
            <span className={`block h-1.5 rounded-full ${i <= stepIndex ? 'bg-accent-strong' : 'bg-parchment'}`} />
            <span className={`mt-1.5 block text-xs ${i === stepIndex ? 'font-semibold text-ink' : 'text-ink-subtle'}`}>
              {i < stepIndex ? '✓ ' : ''}
              {s.id === 'talk' ? scene.talkLabel : s.label}
            </span>
          </li>
        ))}
      </ol>

      {activeDialect !== 'dhut' && (
        <p className="rounded-2xl border border-line bg-surface-1 px-4 py-3 text-sm text-ink-muted">
          {scenario
            ? `The things in this scene are named in Dhut for now. The conversation is in ${dialectName}.`
            : `This scene is in Dhut for now. ${dialectName} words are in the courtyard and in Dialects.`}
        </p>
      )}

      {/* The stage */}
      <div ref={stageRef} className="-mx-4 sm:mx-0 scroll-mt-16">
        <WorldStage
          set={staging.set}
          part={staging.part}
          label={`${scene.title}. ${scene.setting}.`}
          fallbackScene={scene.id}
          pins={pins}
          focus={focus}
          insetTop={8}
          insetBottom={8}
          className="relative aspect-[4/3] sm:aspect-[16/10] sm:rounded-[1.75rem] sm:border border-line shadow-card"
        />
      </div>

      {step === 'discover' && discoverPanel()}
      {step === 'talk' && talkPanel()}
      {step === 'practice' && practicePanel()}
      {step === 'keepsake' && keepsakePanel()}

    </div>
  );
};

/** Short names written under the pins, and where they sit on the still used without 3D (in %) */
const IN_VILLAGE: Record<string, { name: string; x: number; y: number }> = {
  'scene-morning': { name: 'Morning', x: 29, y: 47 },
  'scene-maghe': { name: 'Maghe feast', x: 35, y: 24 },
  'scene-sorathi': { name: 'Sorathi night', x: 71, y: 28 },
  'scene-bazaar': { name: 'Bazaar', x: 76, y: 46 },
};

/** The village seen from above. Every scene is a place in it, and the same scenes are listed underneath. */
const VillageMap: React.FC<{ completedSceneIds: readonly string[]; onOpen: (index: number) => void }> = ({ completedSceneIds, onOpen }) => {
  const [part] = useState(() => dayPartAt(new Date().getHours()));
  const beckons = currentSceneIndex(completedSceneIds);
  const pins: StagePin[] = SCENES.map((s, i) => {
    const done = completedSceneIds.includes(s.id);
    return {
      id: s.id,
      label: `Go to ${s.title}${done ? ' (done)' : ''}`,
      caption: IN_VILLAGE[s.id].name,
      state: i === beckons && !done ? 'new' : 'met',
      x: IN_VILLAGE[s.id].x,
      y: IN_VILLAGE[s.id].y,
      onSelect: () => onOpen(i),
    };
  });
  return (
    <div className="space-y-5">
      <header>
        <h2 className="font-heading font-semibold text-[2rem] leading-[1.1] text-ink">The village</h2>
        <p className="mt-1.5 text-base text-ink-muted">Where would you like to go?</p>
      </header>
      <div className="-mx-4 sm:mx-0">
        <WorldStage
          set="village"
          part={part}
          label="A Magar hill village: a round house, a festival feast, a Sorathi dancer by the fire and a bazaar, joined by a stone path."
          fallbackScene="village"
          pins={pins}
          insetTop={8}
          insetBottom={8}
          className="relative aspect-[4/5] sm:aspect-[16/11] sm:rounded-[1.75rem] sm:border border-line shadow-card"
        />
      </div>
      <nav aria-label="Scenes">
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {SCENES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpen(i)}
                className="w-full min-h-16 flex items-center gap-3 rounded-2xl border border-line bg-surface-1 p-2 pr-3 text-left hover:border-line-strong transition-colors"
              >
                <img src={SCENE_POSTERS[s.id]} alt="" width={80} height={56} className="w-20 h-14 rounded-xl object-cover shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug text-ink">{s.title}</span>
                  <span className="block text-sm word-deva">{s.titleNepali}</span>
                </span>
                {completedSceneIds.includes(s.id) && <Check className="w-5 h-5 text-jade shrink-0" aria-label="Done" />}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};

/** Learn → Scenes: the village, then the scene chosen in it. */
export const VillageScene: React.FC<{
  activeDialect: DialectId;
  completedSceneIds: readonly string[];
  /** Scene to open first, when the learner came from a link to it */
  startSceneId?: string;
  onComplete: (sceneId: string) => void;
  onMeetWord: (key: string) => void;
  onAnswerWord: (key: string, correct: boolean) => void;
}> = ({ activeDialect, completedSceneIds, startSceneId, onComplete, onMeetWord, onAnswerWord }) => {
  // null is the village itself
  const [index, setIndex] = useState<number | null>(() => {
    const wanted = SCENES.findIndex((s) => s.id === startSceneId);
    return wanted >= 0 ? wanted : null;
  });
  const scene = index === null ? undefined : SCENES[index];
  const nextIndex = index === null ? -1 : nextSceneIndex(index, completedSceneIds);

  // The button that was pressed leaves the page, so focus goes to the place that opened
  const placeRef = useRef<HTMLDivElement>(null);
  const go = (to: number | null) => {
    setIndex(to);
    window.scrollTo({ top: 0 });
    placeRef.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={placeRef} tabIndex={-1} role="region" aria-label={scene?.title ?? 'The village'} className="space-y-6 outline-none">
      {scene ? (
        <>
          <button
            type="button"
            onClick={() => go(null)}
            className="min-h-11 -ml-2 px-2 inline-flex items-center gap-2 rounded-xl text-base font-semibold text-accent hover:bg-ink/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            Back to the village
          </button>
          <SceneRunner
            key={scene.id}
            scene={scene}
            activeDialect={activeDialect}
            isCompleted={completedSceneIds.includes(scene.id)}
            onComplete={onComplete}
            onMeetWord={onMeetWord}
            onAnswerWord={onAnswerWord}
            onLeave={() => go(null)}
            nextScene={nextIndex >= 0 ? { title: SCENES[nextIndex].title, open: () => go(nextIndex) } : undefined}
          />
        </>
      ) : (
        <VillageMap completedSceneIds={completedSceneIds} onOpen={go} />
      )}

      {/* Scenes still being written */}
      {!scene && (
        <section aria-labelledby="scenes-ahead" className="pt-4">
          <h3 id="scenes-ahead" className="font-heading font-semibold text-xl text-ink">
            Scenes ahead <span className="text-base font-normal word-deva">आउँदा दृश्यहरू</span>
          </h3>
          <ul className="mt-3 space-y-2.5">
            {UPCOMING_SCENES.map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-2xl border border-dashed border-line-strong bg-surface-1/60 p-4">
                <span className="w-10 h-10 rounded-full border-2 border-dashed border-line-strong text-ink-subtle flex items-center justify-center shrink-0" aria-hidden="true">
                  <PenLine className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block font-heading font-semibold text-lg text-ink leading-snug">{s.title}</span>
                  <span className="block text-sm word-deva">{s.titleNepali}</span>
                  <span className="block mt-1 text-sm text-ink-muted">{s.hook}</span>
                  <span className="block mt-1 text-xs font-semibold text-ink-subtle">Being written</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
