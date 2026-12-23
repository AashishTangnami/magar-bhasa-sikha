import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { COMPARATIVE_VOCABULARY } from '../data/dialectData';
import { COURTYARD_SPOTS, courtyardKeys, courtyardWord, greetingWord, spotOfWord } from '../data/courtyard';
import { LESSONS } from '../data/lessonsData';
import { shuffledOrder } from './shuffle';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');
const LANGUAGES = ['dhut', 'kham', 'kaike'] as const;

describe('the courtyard teaches only recorded words', () => {
  it('has the six same spots in every home', () => {
    expect(COURTYARD_SPOTS.map((s) => s.id)).toEqual(['mother', 'father', 'fire', 'water', 'mountain', 'sun']);
  });
  it('covers all fifteen compared words in each language, each resolving to real data', () => {
    for (const lang of LANGUAGES) {
      const keys = courtyardKeys(lang);
      expect(keys).toHaveLength(COMPARATIVE_VOCABULARY.length);
      expect(new Set(keys).size).toBe(keys.length);
      for (const key of keys) {
        const word = courtyardWord(key);
        expect(word, key).toBeDefined();
        expect(word!.roman.length).toBeGreaterThan(0);
        expect(word!.akkha.length).toBeGreaterThan(0);
        expect(word!.english.length).toBeGreaterThan(0);
      }
    }
  });
  it('keeps the three languages apart', () => {
    expect(courtyardWord(courtyardKeys('kham')[0])!.language).toBe('kham');
    expect(courtyardWord('nothing-here')).toBeUndefined();
  });
});

describe('one word, one spelling', () => {
  it('shares word-library ids for Dhut and points back at the spot', () => {
    expect(courtyardKeys('dhut')).toContain('wb-water');
    expect(spotOfWord('wb-to-drink')).toBe('water');
    expect(spotOfWord('kaike:vocab-fire')).toBe('fire');
    expect(spotOfWord('wb-tiger')).toBeUndefined();
    expect(courtyardWord('wb-tiger')!.language).toBe('dhut');
    expect(greetingWord('dhut').roman).toBe('Jhorle');
    expect(greetingWord('kaike').roman).toBe('Tashi Delek');
  });
  it('spells Akkha from Devanagari', () => {
    expect(courtyardWord('wb-water')!.akkha).toBe('𑀟𑀻');
    expect(courtyardWord('wb-how-are-you')!.roman).toBe('Nāko kunchà le?');
  });
});

describe('honest progress', () => {
  it('starts everyone at zero, with no streak, XP or currency', () => {
    const app = read('src/App.tsx');
    const defaults = app.slice(app.indexOf('DEFAULT_USER_STATS'), app.indexOf('};', app.indexOf('DEFAULT_USER_STATS')));
    expect(defaults.includes('completedLessonIds: []')).toBe(true);
    for (const word of ['streakDays', 'xpPoints', 'mundriCount']) {
      expect(app.includes(word), word).toBe(false);
      expect(read('src/types.ts').includes(word), word).toBe(false);
    }
    for (const f of ['DailyConversationLab', 'LessonLab', 'MagarWordsLearner', 'SandTracingCanvas', 'AppShell', 'AvatarWardrobe']) {
      expect(/\+\d+ XP|\bXP\b|streak/i.test(read(`src/components/${f}.tsx`)), f).toBe(false);
    }
  });
  it('does not claim words that are not there', () => {
    expect(read('src/constants/home.ts').includes('500+')).toBe(false);
    expect(read('src/data/referencesData.ts').includes('५००+')).toBe(false);
    expect(read('src/components/ReferencesAndLinks.tsx').includes('verified')).toBe(false);
  });
});

describe('answers move around', () => {
  it('shuffles lesson and dialogue options', () => {
    expect(read('src/components/LessonLab.tsx').includes('shuffledOrder(')).toBe(true);
    expect(read('src/components/DailyConversationLab.tsx').includes('shuffledOrder(')).toBe(true);
    const places = new Set<number>();
    for (const l of LESSONS)
      l.steps.forEach((s, i) => {
        if (!s.quizQuestion) return;
        const order = shuffledOrder(s.quizQuestion.options.length, `${l.id}-${i}`);
        expect([...order].sort()).toEqual(s.quizQuestion.options.map((_, k) => k));
        places.add(order.indexOf(s.quizQuestion.options.findIndex((o) => o.isCorrect)));
      });
    expect(places.size).toBeGreaterThan(2);
  });
  it('the first quiz accepts the letter आपा really starts with', () => {
    const quiz = LESSONS[0].steps.find((s) => s.quizQuestion)!.quizQuestion!;
    expect(quiz.options.find((o) => o.isCorrect)!.text).toContain('आ');
  });
});
