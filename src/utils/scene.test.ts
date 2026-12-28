import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { SCENES, UPCOMING_SCENES } from '../data/scenes';
import { CONVERSATION_SCENARIOS } from '../data/conversationsData';
import { ATTIRE_HERITAGE, FESTIVAL_HERITAGE, DANCE_HERITAGE } from '../data/heritageData';
import { FOLKLORE_STORIES } from '../data/folkloreData';
import { resolveSeal } from './journey';
import {
  createFoundMask,
  markFound,
  foundCount,
  firstRoman,
  splitFillSentence,
  exerciseAnswer,
  hotspotCoords,
  nextSceneIndex,
  isMagheSeason,
  currentSceneIndex,
  exchangeReplyText,
  fillWord,
} from './scene-engine';

const morning = SCENES[0];

describe('Scene 1: Morning in the village (content)', () => {
  it('has six discoverable things, each a real vocabulary word placed inside the art', () => {
    expect(morning.id).toBe('scene-morning');
    expect(morning.hotspots).toHaveLength(6);
    expect(new Set(morning.hotspots.map((h) => h.id)).size).toBe(6);
    for (const h of morning.hotspots) {
      expect(resolveSeal(h.vocabId), h.vocabId).toBeDefined();
      expect(h.x).toBeGreaterThanOrEqual(5);
      expect(h.x).toBeLessThanOrEqual(95);
      expect(h.y).toBeGreaterThanOrEqual(5);
      expect(h.y).toBeLessThanOrEqual(95);
      expect(h.note.length, h.id).toBeGreaterThan(20);
    }
  });

  it('the conversation is the hearth scenario, with one respectful reply per turn', () => {
    const scenario = CONVERSATION_SCENARIOS.find((s) => s.id === morning.conversationId);
    expect(scenario).toBeDefined();
    for (const turn of scenario!.turns) {
      expect(turn.options.filter((o) => o.isCulturallyAppropriate)).toHaveLength(1);
    }
  });

  it('every practice task is answerable from the scene', () => {
    expect(morning.exercises.length).toBeGreaterThanOrEqual(5);
    const hotspotIds = new Set(morning.hotspots.map((h) => h.id));
    const kinds = new Set(morning.exercises.map((e) => e.kind));
    for (const k of ['find', 'meaning', 'akkha', 'fill'] as const) expect(kinds.has(k), k).toBe(true);
    for (const ex of morning.exercises) {
      expect(resolveSeal(ex.vocabId), ex.vocabId).toBeDefined();
      if (ex.kind === 'find') {
        expect(hotspotIds.has(ex.hotspotId)).toBe(true);
        expect(morning.hotspots.find((h) => h.id === ex.hotspotId)!.vocabId).toBe(ex.vocabId);
        continue;
      }
      expect(ex.options).toContain(ex.vocabId);
      expect(new Set(ex.options).size).toBe(ex.options.length);
      for (const o of ex.options) expect(resolveSeal(o), o).toBeDefined();
      if (ex.kind === 'fill') expect(splitFillSentence(resolveSeal(ex.vocabId)!), ex.vocabId).not.toBeNull();
    }
  });

  it('ends with a real keepsake from the heritage archive', () => {
    expect(morning.keepsake.source).toEqual({ type: 'attire', id: 'attire-ghalek' });
    expect(ATTIRE_HERITAGE.some((a) => a.id === morning.keepsake.source.id)).toBe(true);
  });

  it('teases the scenes still being written', () => {
    expect(UPCOMING_SCENES.length).toBeGreaterThanOrEqual(2);
    for (const u of UPCOMING_SCENES) expect(SCENES.some((s) => s.id === u.id), u.id).toBe(false);
  });
});

describe('every scene is complete and grounded in the data', () => {
  it('has at least two scenes with unique ids and numbers in order', () => {
    expect(SCENES.length).toBeGreaterThanOrEqual(2);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    SCENES.forEach((s, i) => expect(s.number).toBe(i + 1));
  });

  for (const scene of SCENES) {
    it(`${scene.id}: hotspots, talk, practice and keepsake all resolve`, () => {
      expect(scene.hotspots).toHaveLength(6);
      for (const h of scene.hotspots) {
        expect(resolveSeal(h.vocabId), h.vocabId).toBeDefined();
        expect(h.note.length).toBeGreaterThan(20);
      }
      const hasScenario = scene.conversationId !== undefined;
      const hasExchanges = (scene.exchanges?.length ?? 0) > 0;
      const hasVerses = scene.verseStoryId !== undefined;
      expect([hasScenario, hasExchanges, hasVerses].filter(Boolean), 'exactly one talk source').toHaveLength(1);
      if (hasVerses) expect(FOLKLORE_STORIES.some((f) => f.id === scene.verseStoryId)).toBe(true);
      expect(scene.talkLabel.length).toBeGreaterThan(2);
      if (hasScenario) expect(CONVERSATION_SCENARIOS.some((c) => c.id === scene.conversationId)).toBe(true);
      for (const ex of scene.exchanges ?? []) {
        expect(resolveSeal(ex.lineVocabId)?.exampleSentence, ex.lineVocabId).toBeDefined();
        expect(ex.replies.filter((r) => r.fits)).toHaveLength(1);
        for (const r of ex.replies) {
          expect(resolveSeal(r.vocabId), r.vocabId).toBeDefined();
          if (!r.fits) expect(r.why.length).toBeGreaterThan(10);
        }
      }
      const hotspotIds = new Set(scene.hotspots.map((h) => h.id));
      for (const ex of scene.exercises) {
        if (ex.kind === 'find') expect(hotspotIds.has(ex.hotspotId)).toBe(true);
        else {
          expect(ex.options).toContain(ex.vocabId);
          if (ex.kind === 'fill') expect(splitFillSentence(resolveSeal(ex.vocabId)!), ex.vocabId).not.toBeNull();
        }
      }
      const { type, id } = scene.keepsake.source;
      const pool: readonly { id: string }[] =
        type === 'attire'
          ? ATTIRE_HERITAGE
          : type === 'festival'
          ? FESTIVAL_HERITAGE
          : type === 'dance'
          ? DANCE_HERITAGE
          : CONVERSATION_SCENARIOS;
      expect(pool.some((x) => x.id === id), id).toBe(true);
    });
  }

  it('Scene 3 is a Sorathi night sung from the epic; Scene 4 is the haat bazaar', () => {
    expect(SCENES.map((s) => s.id)).toEqual(['scene-morning', 'scene-maghe', 'scene-sorathi', 'scene-bazaar']);
    expect(SCENES[2].verseStoryId).toBe('story-sorathi');
    expect(SCENES[2].keepsake.source).toEqual({ type: 'dance', id: 'dance-sorathi' });
    expect(SCENES[3].conversationId).toBe('village_haat_bazaar');
    expect(SCENES[3].keepsake.source).toEqual({ type: 'scenario', id: 'village_haat_bazaar' });
  });

  it('Scene 2 is the Maghe Sankranti feast, kept as a festival keepsake', () => {
    const maghe = SCENES[1];
    expect(maghe.id).toBe('scene-maghe');
    expect(maghe.keepsake.source).toEqual({ type: 'festival', id: 'festival-maghe-sankranti' });
    expect(maghe.exchanges?.length).toBeGreaterThanOrEqual(3);
  });
});

describe('scene engine', () => {
  it('tracks discovery in a reusable byte mask', () => {
    const mask = createFoundMask(6);
    expect(mask).toBeInstanceOf(Uint8Array);
    expect(markFound(mask, 2)).toBe(true);
    expect(markFound(mask, 2)).toBe(false);
    expect(markFound(mask, 5)).toBe(true);
    expect(foundCount(mask)).toBe(2);
  });

  it('takes the first Roman form of a word and blanks it in the example sentence', () => {
    const mother = resolveSeal('wb-mother')!;
    expect(firstRoman(mother)).toBe('Mai');
    expect(splitFillSentence(mother)).toEqual(['', ' chyā rhangke.']);
    const water = resolveSeal('wb-water')!;
    expect(splitFillSentence(water)).toEqual(['', ' tungi!']);
    expect(splitFillSentence(resolveSeal('wb-mountain')!)).toBeNull();
  });

  it('keeps every scene open and starts at the first unfinished one', () => {
    const screen = readFileSync('src/components/VillageScene.tsx', 'utf8');
    expect(/\bLock\b|locked|disabled=\{!unlocked/i.test(screen)).toBe(false);
    expect(currentSceneIndex([])).toBe(0);
    expect(currentSceneIndex(['scene-morning'])).toBe(1);
    expect(currentSceneIndex(SCENES.map((s) => s.id))).toBe(SCENES.length - 1);
  });

  it('opens on the village, lists every scene below it, and leads back there', () => {
    const screen = readFileSync('src/components/VillageScene.tsx', 'utf8');
    expect(screen.includes('set="village"')).toBe(true);
    expect(screen.includes('Back to the village')).toBe(true);
    expect(screen.includes('wanted >= 0 ? wanted : null')).toBe(true);
  });

  it('offers the following scene, then any that were skipped', () => {
    const all = SCENES.map((s) => s.id);
    const last = all.length - 1;
    expect(nextSceneIndex(0, [])).toBe(1);
    expect(nextSceneIndex(last, [all[last]])).toBe(0);
    expect(nextSceneIndex(last, [all[0], all[last]])).toBe(1);
    expect(nextSceneIndex(last, all)).toBe(-1);
  });

  it('knows the weeks around Maghe Sankranti', () => {
    const winter = new Date(2027, 0, 5), summer = new Date(2027, 6, 5);
    expect(isMagheSeason(winter)).toBe(true);
    expect(isMagheSeason(new Date(2026, 11, 22))).toBe(true);
    expect(isMagheSeason(summer)).toBe(false);
  });

  it('blanks words regardless of capitalisation and keeps the sentence’s own spelling', () => {
    const howMuch = resolveSeal('wb-how-much')!;
    expect(splitFillSentence(howMuch)).toEqual(['Isko mol ', ' le?']);
    expect(fillWord(howMuch)).toBe('khyak');
    expect(fillWord(resolveSeal('wb-mother')!)).toBe('Mai');
  });

  it('shows a reply as its example sentence when it has one, otherwise the word', () => {
    expect(exchangeReplyText(resolveSeal('wb-hello')!).roman).toBe('Jhorle aapa aama!');
    expect(exchangeReplyText(resolveSeal('wb-yes')!).roman).toBe('Aale / Ho');
  });

  it('knows each task answer and compiles hotspot positions into typed arrays', () => {
    const find = morning.exercises.find((e) => e.kind === 'find')!;
    expect(exerciseAnswer(find)).toBe(find.kind === 'find' ? find.hotspotId : '');
    const coords = hotspotCoords(morning);
    expect(coords.xs).toBeInstanceOf(Float32Array);
    expect(coords.xs.length).toBe(6);
    expect(coords.ys[0]).toBeCloseTo(morning.hotspots[0].y, 4);
    expect(hotspotCoords(morning)).toBe(coords);
  });
});
