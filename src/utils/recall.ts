/**
 * Spaced recall: which words the learner has met, how well each is remembered, and when it is asked next.
 * Index-aligned arrays; every update copies, so a book can live in React state.
 */
export interface RecallBook {
  readonly keys: readonly string[];
  readonly box: Uint8Array;
  /** Local day number each word is next asked on */
  readonly due: Uint16Array;
}

/** Days until the next question, per box */
const WAIT = new Uint8Array([1, 1, 3, 7, 16, 35]);
const TOP_BOX = WAIT.length - 1;
const MAX_WORDS = 2000;
/** Boxes at or above this were remembered on at least two different days */
export const KNOWN_BOX = 2;

export const createRecallBook = (): RecallBook => ({ keys: [], box: new Uint8Array(0), due: new Uint16Array(0) });

/** Whole local days since 1970 */
export const dayNumber = (date: Date): number => Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);

/** Adds a word, ready to be asked today. The same book is returned when the word is already in it. */
export function meetWord(book: RecallBook, key: string, today: number): RecallBook {
  if (book.keys.includes(key) || book.keys.length >= MAX_WORDS) return book;
  const n = book.keys.length;
  const box = new Uint8Array(n + 1);
  const due = new Uint16Array(n + 1);
  box.set(book.box);
  due.set(book.due);
  due[n] = today;
  return { keys: [...book.keys, key], box, due };
}

/** Right answers move a due word up one box, at most once a day; a miss starts it again tomorrow. */
export function answerWord(book: RecallBook, key: string, correct: boolean, today: number): RecallBook {
  const i = book.keys.indexOf(key);
  if (i < 0) return book;
  if (correct && book.due[i] > today) return book;
  const box = book.box.slice();
  const due = book.due.slice();
  box[i] = correct ? Math.min(TOP_BOX, box[i] + 1) : 0;
  due[i] = today + WAIT[box[i]];
  return { keys: book.keys, box, due };
}

export const dueKeys = (book: RecallBook, today: number): string[] => book.keys.filter((_, i) => book.due[i] <= today);

export function dueCount(book: RecallBook, today: number): number {
  let n = 0;
  for (let i = 0; i < book.due.length; i++) if (book.due[i] <= today) n++;
  return n;
}

export function isKnown(book: RecallBook, key: string): boolean {
  const i = book.keys.indexOf(key);
  return i >= 0 && book.box[i] >= KNOWN_BOX;
}

export function knownCount(book: RecallBook): number {
  let n = 0;
  for (let i = 0; i < book.box.length; i++) if (book.box[i] >= KNOWN_BOX) n++;
  return n;
}

const nextRandom = (state: number): number => (Math.imul(state, 48271) >>> 0) % 2147483647 || 1;

/** `n` distinct choices holding `answer` once; the same seed gives the same order. */
export function recallOptions(answer: string, pool: readonly string[], n: number, seed: number): string[] {
  const others = [...new Set(pool)].filter((k) => k !== answer);
  let state = nextRandom((Math.imul(seed + 1, 2654435761) >>> 0) % 2147483646 + 1);
  for (let i = others.length - 1; i > 0; i--) {
    state = nextRandom(state);
    const j = state % (i + 1);
    [others[i], others[j]] = [others[j], others[i]];
  }
  const options = others.slice(0, Math.max(0, n - 1));
  state = nextRandom(nextRandom(state));
  options.splice(state % (options.length + 1), 0, answer);
  return options;
}

/** Storage form: { word key: [box, due day] } */
export function serializeRecallBook(book: RecallBook): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  for (let i = 0; i < book.keys.length; i++) out[book.keys[i]] = [book.box[i], book.due[i]];
  return out;
}

const clampInt = (value: unknown, max: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : 0;

/** Reads untrusted storage; anything that is not [number, number] is dropped. */
export function parseRecallBook(value: unknown): RecallBook {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return createRecallBook();
  const entries = Object.entries(value)
    .filter(([, v]) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number'))
    .slice(0, MAX_WORDS) as [string, [number, number]][];
  return {
    keys: entries.map(([k]) => k),
    box: Uint8Array.from(entries, ([, v]) => clampInt(v[0], TOP_BOX)),
    due: Uint16Array.from(entries, ([, v]) => clampInt(v[1], 65_535)),
  };
}
