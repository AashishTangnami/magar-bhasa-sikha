import { UserStats } from '../types';
import { JOURNEY_CHAPTERS, CHAPTER_RULE_KIND, CHAPTER_RULE_COUNT } from '../data/journeyData';
import { MagarWordEntry, WIKIBOOKS_MAGAR_VOCABULARY } from '../data/wikibooksVocabulary';

export const CHAPTER_LOCKED = 0;
export const CHAPTER_OPEN = 1;
export const CHAPTER_DONE = 2;

const RULE_GLYPHS = 1;
const RULE_LESSONS = 2;

type JourneyProgress = Pick<UserStats, 'tracedGlyphIds' | 'completedLessonIds'> & {
  openedChapterIds: readonly string[];
};

/**
 * Writes each chapter's state (locked / open / done) into `out` and returns it.
 * A chapter is done once its story was opened and its rule is met; it is open only when
 * the chapter above it is done, so the path is walked in order.
 */
export function computeChapterStates(
  progress: JourneyProgress,
  out: Uint8Array = new Uint8Array(JOURNEY_CHAPTERS.length)
): Uint8Array {
  const glyphs = progress.tracedGlyphIds.length;
  const lessons = progress.completedLessonIds.length;
  let previousDone = true;
  for (let i = 0; i < JOURNEY_CHAPTERS.length; i++) {
    if (!previousDone) {
      out[i] = CHAPTER_LOCKED;
      continue;
    }
    const kind = CHAPTER_RULE_KIND[i];
    const need = CHAPTER_RULE_COUNT[i];
    const ruleMet = kind === RULE_GLYPHS ? glyphs >= need : kind === RULE_LESSONS ? lessons >= need : true;
    const done = ruleMet && progress.openedChapterIds.includes(JOURNEY_CHAPTERS[i].id);
    out[i] = done ? CHAPTER_DONE : CHAPTER_OPEN;
    previousDone = done;
  }
  return out;
}

/** Index of the first chapter that is not done, or -1 when the whole path is walked. */
export function currentChapterIndex(states: Uint8Array): number {
  for (let i = 0; i < states.length; i++) if (states[i] !== CHAPTER_DONE) return i;
  return -1;
}

const VOCAB_INDEX_BY_ID = new Map<string, number>();
for (let i = 0; i < WIKIBOOKS_MAGAR_VOCABULARY.length; i++) VOCAB_INDEX_BY_ID.set(WIKIBOOKS_MAGAR_VOCABULARY[i].id, i);

/** Vocabulary entry for a chapter seal id. */
export function resolveSeal(id: string): MagarWordEntry | undefined {
  const index = VOCAB_INDEX_BY_ID.get(id);
  return index === undefined ? undefined : WIKIBOOKS_MAGAR_VOCABULARY[index];
}

/** Index into WIKIBOOKS_MAGAR_VOCABULARY for a seal id (-1 when unknown). */
export function sealVocabIndex(id: string): number {
  return VOCAB_INDEX_BY_ID.get(id) ?? -1;
}
