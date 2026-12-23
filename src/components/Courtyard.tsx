import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Moon, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { DialectId } from '../types';
import { DIALECTS } from '../data/dialectData';
import {
  COURTYARD_SPOTS, CourtyardWord, SpotId, courtyardKeys, courtyardWord, greetingWord, spotKeys, spotOfWord,
} from '../data/courtyard';
import { RecallBook, dayNumber, dueKeys, isKnown, recallOptions } from '../utils/recall';
import { DAY_PARTS, DayPart, dayPartAt } from '../world/daylight';
import { shortDialectName } from './AppShell';
import { StagePin, WorldStage } from './WorldStage';

interface CourtyardProps {
  language: DialectId;
  languageChosen: boolean;
  onChooseLanguage: (id: DialectId) => void;
  recall: RecallBook;
  onMeetWord: (key: string) => void;
  onAnswerWord: (key: string, correct: boolean) => void;
  onOpenScenes: () => void;
}

type View =
  | { readonly kind: 'rest' }
  | { readonly kind: 'word'; readonly spot: SpotId; readonly at: number }
  | { readonly kind: 'recall'; readonly queue: readonly string[]; readonly at: number; readonly picked: string | null; readonly right: number }
  | { readonly kind: 'done'; readonly asked: number; readonly right: number };

const REST: View = { kind: 'rest' };
const MAX_QUESTIONS = 8;

const PART_ICON = { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon } as const;
const PART_NAME: Record<DayPart, string> = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };

const PLACE: Record<DialectId, string> = {
  dhut: 'a hill home with a thatched roof and a slate water spout',
  kham: 'a stone house with a flat roof among pines',
  kaike: 'a stone house in a high dry valley, with prayer flags',
};

const PRIMARY =
  'w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 rounded-2xl bg-accent text-on-accent font-semibold text-base hover:bg-accent-strong transition-colors';

/** A word in its three scripts. A word the learner remembers is shown without its meaning. */
const WordLines: React.FC<{ word: CourtyardWord; known: boolean }> = ({ word, known }) => {
  const [shown, setShown] = useState(false);
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`font-heading font-semibold word-primary leading-tight break-words ${word.roman.length > 14 ? 'text-2xl' : 'text-3xl'}`}>
            {word.roman}
          </h2>
          <p className="text-lg word-deva">{word.deva}</p>
        </div>
        <p className={`font-akkha word-akkha leading-snug text-right ${word.akkha.length > 16 ? 'text-xl' : 'text-3xl'}`} lang="mrr" title="Akkha Lipi">
          {word.akkha}
        </p>
      </div>
      {known && !shown ? (
        <button
          type="button"
          onClick={() => setShown(true)}
          className="mt-2 min-h-11 px-4 rounded-full border border-line-strong text-sm font-semibold text-ink hover:bg-ink/5 transition-colors"
        >
          Show meaning
        </button>
      ) : (
        <>
          <p className="mt-1.5 text-base text-ink">
            {word.english}
            {word.also && <span className="text-ink-muted"> · also {word.also}</span>}
          </p>
          {word.note && <p className="mt-1.5 font-story italic text-sm text-ink-muted">{word.note}</p>}
        </>
      )}
    </>
  );
};

/** Home: the family's courtyard. Everything in it has a name, and the family asks for the names back. */
export const Courtyard: React.FC<CourtyardProps> = ({
  language, languageChosen, onChooseLanguage, recall, onMeetWord, onAnswerWord, onOpenScenes,
}) => {
  const [part, setPart] = useState<DayPart>(() => dayPartAt(new Date().getHours()));
  const [view, setView] = useState<View>(REST);
  const [choice, setChoice] = useState<DialectId>(language);
  const cardRef = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState({ height: 220, wide: false, short: false });

  const shown = languageChosen ? language : choice;
  const today = dayNumber(new Date());
  const greeting = greetingWord(shown);
  const mother = courtyardWord(courtyardKeys(shown)[0])!;

  // A change of language in the header starts the courtyard afresh
  useEffect(() => setView(REST), [language]);

  const due = useMemo(
    () => dueKeys(recall, today).filter((key) => courtyardWord(key)?.language === language),
    [recall, today, language]
  );
  const homeKeys = useMemo(() => courtyardKeys(shown), [shown]);
  const met = useMemo(() => new Set(recall.keys), [recall]);
  const metCount = homeKeys.reduce((n, key) => n + (met.has(key) ? 1 : 0), 0);
  const nextSpot = COURTYARD_SPOTS.find((s) => (s.id !== 'sun' || part !== 'night') && spotKeys(s, language).some((key) => !met.has(key)));

  // The scene is framed in the space the card leaves free
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const wide = window.matchMedia('(min-width: 768px)');
    const measure = () =>
      setCard({ height: el.offsetHeight, wide: wide.matches, short: el.parentElement!.offsetHeight < 560 });
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    wide.addEventListener('change', measure);
    return () => {
      watch.disconnect();
      wide.removeEventListener('change', measure);
    };
  }, []);

  // Move focus to the card when its content changes, so keyboard and screen-reader users follow along
  const moved = useRef(false);
  const viewKey = view.kind === 'word' ? `${view.spot}-${view.at}` : view.kind === 'recall' ? `ask-${view.at}` : view.kind;
  useEffect(() => {
    if (moved.current) cardRef.current?.focus({ preventScroll: true });
    moved.current = true;
  }, [viewKey]);

  const openSpot = (id: SpotId, at = 0) => {
    const keys = spotKeys(COURTYARD_SPOTS.find((s) => s.id === id)!, language);
    onMeetWord(keys[at]);
    setView({ kind: 'word', spot: id, at });
  };

  const openNextNew = () => {
    if (!nextSpot) return;
    openSpot(nextSpot.id, spotKeys(nextSpot, language).findIndex((key) => !met.has(key)));
  };

  const asking = view.kind === 'recall' ? courtyardWord(view.queue[view.at]) : undefined;
  const options = useMemo(() => {
    if (!asking) return [];
    const isQuestion = asking.english.endsWith('?');
    const others = [...homeKeys, ...recall.keys].filter((key) => {
      const w = courtyardWord(key);
      return w && w.language === asking.language && w.roman !== asking.roman && w.english !== asking.english;
    });
    // Compare like with like: a sentence next to two nouns answers itself
    const alike = others.filter((key) => courtyardWord(key)!.english.endsWith('?') === isQuestion);
    const pool = new Set(alike).size >= 2 ? alike : others;
    return recallOptions(asking.key, pool, 3, today + asking.key.length * 31 + (view.kind === 'recall' ? view.at : 0));
    // The three choices stay put while a question is on screen
  }, [asking?.key]);

  const answer = (key: string) => {
    if (view.kind !== 'recall' || view.picked !== null || !asking) return;
    const right = key === asking.key;
    onAnswerWord(asking.key, right);
    setView({ ...view, picked: key, right: view.right + (right ? 1 : 0) });
  };

  const nextQuestion = () => {
    if (view.kind !== 'recall') return;
    if (view.at + 1 < view.queue.length) setView({ ...view, at: view.at + 1, picked: null });
    else setView({ kind: 'done', asked: view.queue.length, right: view.right });
  };

  // During a question the pins are hidden: their captions would give the answer away
  const pins: StagePin[] =
    !languageChosen || view.kind === 'recall'
      ? []
      : COURTYARD_SPOTS.filter((s) => s.id !== 'sun' || part !== 'night').map((s) => {
          const word = courtyardWord(spotKeys(s, language)[0])!;
          const seen = met.has(word.key);
          return {
            id: s.id,
            x: s.x,
            y: s.y,
            label: seen ? `${word.roman}, ${s.object}` : `Ask about ${s.object}`,
            caption: seen ? word.roman : undefined,
            state: view.kind === 'word' && view.spot === s.id ? 'open' : seen ? 'met' : 'new',
            onSelect: () => openSpot(s.id),
          };
        });

  const focus = view.kind === 'word' ? view.spot : asking ? spotOfWord(asking.key) ?? 'mother' : null;
  const dark = part === 'dusk' || part === 'night';
  const PartIcon = PART_ICON[part];
  const nextPart = DAY_PARTS[(DAY_PARTS.indexOf(part) + 1) % DAY_PARTS.length];

  const body = () => {
    if (!languageChosen) {
      return (
        <>
          <h2 className="font-heading font-semibold text-xl text-ink">Which Magar does your family speak?</h2>
          <p className="mt-1 text-sm text-ink-muted">Not sure? Choose where your family comes from.</p>
          <div role="radiogroup" aria-label="Magar language" className="mt-3 space-y-1.5">
            {Object.values(DIALECTS).map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={d.id === choice}
                onClick={() => setChoice(d.id)}
                className={`w-full min-h-12 px-3.5 py-2 rounded-2xl border text-left transition-colors ${
                  d.id === choice ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'
                }`}
              >
                <span className="block text-base font-semibold text-ink leading-tight">{shortDialectName(d.name)}</span>
                <span className="block text-xs text-ink-muted truncate">{d.region.split(' (')[0]}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => onChooseLanguage(choice)} className={`mt-3 ${PRIMARY}`}>
            Come in
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </>
      );
    }

    if (view.kind === 'word') {
      const keys = spotKeys(COURTYARD_SPOTS.find((s) => s.id === view.spot)!, language);
      const word = courtyardWord(keys[view.at])!;
      const last = view.at + 1 >= keys.length;
      return (
        <>
          <WordLines key={word.key} word={word} known={isKnown(recall, word.key)} />
          <div className="mt-3 flex items-center gap-2">
            {view.at > 0 && (
              <button
                type="button"
                onClick={() => openSpot(view.spot, view.at - 1)}
                aria-label="Previous word"
                className="w-12 h-12 shrink-0 rounded-2xl border border-line-strong text-ink inline-flex items-center justify-center hover:bg-ink/5"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
            {last ? (
              <button type="button" onClick={() => setView(REST)} className={PRIMARY}>
                Back to the courtyard
              </button>
            ) : (
              <button type="button" onClick={() => openSpot(view.spot, view.at + 1)} className={PRIMARY}>
                Next word
                <span className="font-normal tabular-nums">{view.at + 1} of {keys.length}</span>
              </button>
            )}
          </div>
        </>
      );
    }

    if (view.kind === 'recall' && asking) {
      const done = view.picked !== null;
      const right = view.picked === asking.key;
      return (
        <>
          <p className="text-sm text-ink-muted">
            {mother.roman} asks · {view.at + 1} of {view.queue.length}
          </p>
          <h2 className="mt-0.5 font-heading font-semibold text-xl text-ink">How do you say “{asking.english}”?</h2>
          <div className="mt-3 space-y-1.5" role="group" aria-label="Answers">
            {options.map((key) => {
              const w = courtyardWord(key)!;
              const isAnswer = done && key === asking.key;
              const isMiss = done && key === view.picked && !right;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => answer(key)}
                  disabled={done}
                  className={`w-full min-h-12 px-4 py-1.5 flex items-center gap-3 rounded-2xl border-2 text-left transition-colors ${
                    isAnswer ? 'border-jade' : isMiss ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <span className="flex-1 min-w-0">
                    <span className="font-semibold text-base word-primary">{w.roman}</span>{' '}
                    <span className="text-sm word-deva">{w.deva}</span>
                  </span>
                  {isAnswer && <Check className="w-5 h-5 text-jade shrink-0" aria-label="Right answer" />}
                  {isMiss && <X className="w-5 h-5 text-accent shrink-0" aria-label="Your answer" />}
                </button>
              );
            })}
          </div>
          {done && (
            <button type="button" onClick={nextQuestion} className={`mt-3 ${PRIMARY}`}>
              {right ? 'Yes. ' : 'It comes back tomorrow. '}
              {view.at + 1 < view.queue.length ? 'Next' : 'Finish'}
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </>
      );
    }

    if (view.kind === 'done') {
      return (
        <>
          <h2 className="font-heading font-semibold text-xl text-ink">
            You remembered {view.right} of {view.asked}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {mother.roman} will ask again when a word is ready to fade. Remember it on two different days and the family stops translating it for you.
          </p>
          <button type="button" onClick={() => setView(REST)} className={`mt-3 ${PRIMARY}`}>
            Back to the courtyard
          </button>
        </>
      );
    }

    return due.length > 0 ? (
      <>
        <h2 className="font-heading font-semibold text-xl text-ink">
          {mother.roman} has {due.length === 1 ? 'a word' : `${Math.min(due.length, MAX_QUESTIONS)} words`} to ask you
        </h2>
        <p className="mt-1 text-sm text-ink-muted [@media(max-height:640px)]:hidden">Or tap anything in the courtyard to learn its name.</p>
        <button
          type="button"
          onClick={() => setView({ kind: 'recall', queue: due.slice(0, MAX_QUESTIONS), at: 0, picked: null, right: 0 })}
          className={`mt-3 ${PRIMARY}`}
        >
          Answer {mother.roman}
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </>
    ) : (
      <>
        <h2 className="font-heading font-semibold text-xl text-ink">
          {metCount === 0 ? 'Everything here has a Magar name' : `${metCount} of ${homeKeys.length} courtyard words met`}
        </h2>
        <p className="mt-1 text-sm text-ink-muted [@media(max-height:640px)]:hidden">
          {nextSpot ? 'Tap anything in the courtyard. The family will ask you for the words later.' : 'You have met every word here. The village has more.'}
        </p>
        <button type="button" onClick={nextSpot ? openNextNew : onOpenScenes} className={`mt-3 ${PRIMARY}`}>
          {nextSpot ? (metCount === 0 ? `Greet ${mother.roman}` : 'Meet the next word') : 'Walk into the village'}
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </>
    );
  };

  return (
    <section
      aria-label={`${shortDialectName(DIALECTS[shown].name)} courtyard`}
      className="relative h-[calc(100svh-5rem)] md:h-[calc(100svh-5.5rem)] min-h-[30rem]"
    >
      <WorldStage
        set={`home-${shown}`}
        part={part}
        label={`A family courtyard at ${PART_NAME[part].toLowerCase()}: ${PLACE[shown]}. A mother stands by the hearth and a father sits beside it.`}
        fallbackScene="scene-morning"
        pins={pins}
        focus={focus}
        insetTop={card.wide ? 60 : card.short ? 36 : 96}
        insetBottom={card.wide ? 60 : card.height + 78}
        insetLeft={card.wide ? 420 : 0}
        className="absolute inset-0"
      />

      {/* Greeting, written in the sky */}
      <header className={`pointer-events-none absolute left-4 sm:left-6 md:left-8 top-4 md:top-8 transition-opacity duration-300 ${focus ? 'opacity-0' : ''} ${
          languageChosen ? '' : '[@media(max-height:640px)]:hidden'
        } ${dark ? 'text-amber-50' : 'text-stone-900'}`}>
        <h1 className="font-heading font-semibold leading-none text-[clamp(2.25rem,10vw,4rem)]">{greeting.roman}!</h1>
        <p className="mt-1.5 text-lg md:text-xl">
          <span>{greeting.deva}</span>{' '}
          <span className="font-akkha" lang="mrr">
            {greeting.akkha}
          </span>
        </p>
      </header>

      <button
        type="button"
        onClick={() => setPart(nextPart)}
        aria-label={`Time of day: ${PART_NAME[part]}. Change to ${PART_NAME[nextPart].toLowerCase()}`}
        title={`Change to ${PART_NAME[nextPart].toLowerCase()}`}
        className="absolute right-3 top-[4.25rem] w-11 h-11 rounded-full bg-stone-950/40 text-white flex items-center justify-center hover:bg-stone-950/60 transition-colors"
      >
        <PartIcon className="w-5 h-5" aria-hidden="true" />
      </button>

      <div
        ref={cardRef}
        tabIndex={-1}
        aria-live="polite"
        className="absolute inset-x-3 bottom-[4.25rem] md:right-auto md:left-8 md:bottom-24 md:w-[23.5rem] rounded-[1.5rem] border border-line bg-surface-1 shadow-float p-4 md:p-5 focus:outline-none"
      >
        {view.kind === 'word' && (
          <button
            type="button"
            onClick={() => setView(REST)}
            aria-label="Close"
            className="absolute -top-5 right-3 w-11 h-11 rounded-full border border-line bg-surface-1 text-ink shadow-card inline-flex items-center justify-center hover:bg-surface-2"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
        {body()}
      </div>
    </section>
  );
};
