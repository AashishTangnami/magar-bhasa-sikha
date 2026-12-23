import { DialectId } from '../types';
import { devaToAkkha } from '../utils/akkha-script';
import { COMPARATIVE_VOCABULARY } from './dialectData';
import { WIKIBOOKS_MAGAR_VOCABULARY } from './wikibooksVocabulary';

/**
 * The family courtyard. Six places, the same in every home; each holds words from the comparison table,
 * so nothing is taught in one language that the data does not record in the other two.
 */
export type SpotId = 'mother' | 'father' | 'fire' | 'water' | 'mountain' | 'sun';

export interface CourtyardSpot {
  readonly id: SpotId;
  /** What the learner taps, in English */
  readonly object: string;
  /** COMPARATIVE_VOCABULARY ids, the thing itself first */
  readonly rows: readonly string[];
  /** Position on the flat drawing used when 3D is not available, in % */
  readonly x: number;
  readonly y: number;
}

export const COURTYARD_SPOTS: readonly CourtyardSpot[] = [
  { id: 'mother', object: 'the mother', rows: ['vocab-mother', 'vocab-greeting', 'vocab-how-are-you', 'vocab-ghalek', 'vocab-thank-you'], x: 74, y: 62 },
  { id: 'father', object: 'the father', rows: ['vocab-father', 'vocab-what-name', 'vocab-where-live', 'vocab-madal'], x: 60, y: 74 },
  { id: 'fire', object: 'the hearth', rows: ['vocab-fire', 'vocab-eat-food'], x: 49, y: 82 },
  { id: 'water', object: 'the water spout', rows: ['vocab-water', 'vocab-drink-water'], x: 91, y: 74 },
  { id: 'mountain', object: 'the mountain', rows: ['vocab-mountain'], x: 34, y: 26 },
  { id: 'sun', object: 'the sun', rows: ['vocab-sun'], x: 76, y: 20 },
];

/** Dhut words that are also in the word library share its id, so progress counts once. */
const DHUT_LIBRARY_ID: Readonly<Record<string, string>> = {
  'vocab-mother': 'wb-mother',
  'vocab-greeting': 'wb-hello',
  'vocab-how-are-you': 'wb-how-are-you',
  'vocab-thank-you': 'wb-thank-you',
  'vocab-father': 'wb-father',
  'vocab-what-name': 'wb-what-is-your-name',
  'vocab-where-live': 'wb-where-do-you-live',
  'vocab-fire': 'wb-fire',
  'vocab-eat-food': 'wb-to-eat',
  'vocab-water': 'wb-water',
  'vocab-drink-water': 'wb-to-drink',
  'vocab-mountain': 'wb-mountain',
  'vocab-sun': 'wb-sun',
};

export interface CourtyardWord {
  readonly key: string;
  readonly language: DialectId;
  readonly roman: string;
  /** Other recorded forms, or '' */
  readonly also: string;
  readonly deva: string;
  readonly akkha: string;
  readonly english: string;
  readonly phonetic: string;
  readonly note: string;
}

const keyFor = (language: DialectId, row: string): string =>
  (language === 'dhut' && DHUT_LIBRARY_ID[row]) || `${language}:${row}`;

const firstForm = (text: string): string => text.split(/\s*\/\s*|\s*\[/)[0].trim();
const otherForms = (text: string): string => text.replace(/\[.*?\]/g, '').split('/').slice(1).map((s) => s.trim()).join(', ');
/** 'Water (Life Spring)' → 'Water' */
const shortMeaning = (text: string): string => text.split(/\s*[/(]/)[0].trim();

const WORDS = new Map<string, CourtyardWord>();
const NOTES = new Map<string, string>();
for (const row of COMPARATIVE_VOCABULARY) if (row.culturalContext) NOTES.set(keyFor('dhut', row.id), row.culturalContext);

for (const w of WIKIBOOKS_MAGAR_VOCABULARY) {
  const deva = firstForm(w.magarDeva);
  WORDS.set(w.id, {
    key: w.id,
    language: 'dhut',
    roman: firstForm(w.magarRoman),
    also: otherForms(w.magarRoman),
    deva,
    akkha: devaToAkkha(deva),
    english: shortMeaning(w.english),
    phonetic: firstForm(w.phonetic),
    note: NOTES.get(w.id) ?? '',
  });
}
for (const row of COMPARATIVE_VOCABULARY) {
  for (const language of ['dhut', 'kham', 'kaike'] as const) {
    const key = keyFor(language, row.id);
    if (WORDS.has(key)) continue;
    const form = row[language];
    const deva = firstForm(form.deva);
    WORDS.set(key, {
      key,
      language,
      roman: firstForm(form.word),
      also: otherForms(form.word),
      deva,
      akkha: devaToAkkha(deva),
      english: shortMeaning(row.english),
      phonetic: firstForm(form.phonetic),
      note: row.culturalContext ?? '',
    });
  }
}

/** Any word the learner can carry: courtyard words in three languages and the whole Dhut library. */
export const courtyardWord = (key: string): CourtyardWord | undefined => WORDS.get(key);

/** Word keys held by one spot, in the order they are met. */
export const spotKeys = (spot: CourtyardSpot, language: DialectId): string[] => spot.rows.map((row) => keyFor(language, row));

export const courtyardKeys = (language: DialectId): string[] => COURTYARD_SPOTS.flatMap((spot) => spotKeys(spot, language));

/** The spot a word belongs to, so the family can point at it when asking. */
export function spotOfWord(key: string): SpotId | undefined {
  const word = WORDS.get(key);
  return word ? COURTYARD_SPOTS.find((spot) => spotKeys(spot, word.language).includes(key))?.id : undefined;
}

/** How each home says hello. */
export const greetingWord = (language: DialectId): CourtyardWord => WORDS.get(keyFor(language, 'vocab-greeting'))!;
