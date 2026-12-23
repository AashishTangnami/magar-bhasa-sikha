import { LearningScene, SCENES, SceneExercise } from '../data/scenes';
import { MagarWordEntry } from '../data/wikibooksVocabulary';

/** One byte per hotspot: 1 once the learner has found it. Caller owns and reuses the buffer. */
export function createFoundMask(count: number): Uint8Array {
  return new Uint8Array(count);
}

/** Marks hotspot `i` found; true only the first time. */
export function markFound(mask: Uint8Array, i: number): boolean {
  if (mask[i] === 1) return false;
  mask[i] = 1;
  return true;
}

export function foundCount(mask: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < mask.length; i++) n += mask[i];
  return n;
}

/** 'Mai / Aama' → 'Mai' */
export function firstRoman(entry: MagarWordEntry): string {
  return entry.magarRoman.split('/')[0].trim();
}

/** The word's example sentence split around its first Roman form (any capitalisation), or null when it has none. */
export function splitFillSentence(entry: MagarWordEntry): [string, string] | null {
  const sentence = entry.exampleSentence?.magar;
  if (!sentence) return null;
  const word = firstRoman(entry);
  const at = sentence.toLowerCase().indexOf(word.toLowerCase());
  if (at < 0) return null;
  return [sentence.slice(0, at), sentence.slice(at + word.length)];
}

/** The blanked word exactly as written in the example sentence ('khyak' inside 'Isko mol khyak le?'). */
export function fillWord(entry: MagarWordEntry): string {
  const sentence = entry.exampleSentence?.magar ?? '';
  const word = firstRoman(entry);
  const at = sentence.toLowerCase().indexOf(word.toLowerCase());
  return at < 0 ? word : sentence.slice(at, at + word.length);
}

/** Hotspot id for find tasks, vocabulary id otherwise. */
export function exerciseAnswer(ex: SceneExercise): string {
  return ex.kind === 'find' ? ex.hotspotId : ex.vocabId;
}

export interface HotspotCoords {
  readonly xs: Float32Array;
  readonly ys: Float32Array;
}

const coordsCache = new WeakMap<LearningScene, HotspotCoords>();

/** Hotspot centres (% of the art box) as SoA typed arrays, compiled once per scene. */
export function hotspotCoords(scene: LearningScene): HotspotCoords {
  const cached = coordsCache.get(scene);
  if (cached) return cached;
  const n = scene.hotspots.length;
  const coords = { xs: new Float32Array(n), ys: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    coords.xs[i] = scene.hotspots[i].x;
    coords.ys[i] = scene.hotspots[i].y;
  }
  coordsCache.set(scene, coords);
  return coords;
}

export const MAGHE_SCENE_ID = 'scene-maghe';

/** The weeks around Maghe Sankranti (the 1st of Magh, mid-January): 20 December to 20 January. */
export function isMagheSeason(date: Date): boolean {
  return (date.getMonth() === 11 && date.getDate() >= 20) || (date.getMonth() === 0 && date.getDate() <= 20);
}

/** Scenes unlock in order; the festival scene is also open to everyone in its season. */
export function isSceneUnlocked(index: number, completedIds: readonly string[], today?: Date): boolean {
  if (index === 0 || completedIds.includes(SCENES[index - 1].id)) return true;
  return today !== undefined && SCENES[index].id === MAGHE_SCENE_ID && isMagheSeason(today);
}

/** First unfinished scene, or the last one when every scene is finished. */
export function currentSceneIndex(completedIds: readonly string[]): number {
  for (let i = 0; i < SCENES.length; i++) if (!completedIds.includes(SCENES[i].id)) return i;
  return SCENES.length - 1;
}

/** A reply shown as its example sentence when it has one, otherwise as the word itself. */
export function exchangeReplyText(entry: MagarWordEntry): { roman: string; deva: string; english: string } {
  const ex = entry.exampleSentence;
  return ex
    ? { roman: ex.magar, deva: ex.deva, english: ex.english }
    : { roman: entry.magarRoman, deva: entry.magarDeva, english: entry.english };
}
