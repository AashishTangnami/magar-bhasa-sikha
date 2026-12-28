import { FOLKLORE_STORIES } from '../data/folkloreData';
import {
  ATTIRE_HERITAGE, CULINARY_HERITAGE, DANCE_HERITAGE, FESTIVAL_HERITAGE, INSTRUMENT_HERITAGE, MAGARAT_HISTORY,
} from '../data/heritageData';
import type { ArchiveEntry, HeritageTab } from '../types/culturalManuscript';

const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);
const WEARER: Record<string, string> = { men: 'Worn by men', women: 'Worn by women', jewelry: 'Ornament', ceremonial: 'Ceremonial' };

/** "Palpa (पाल्पा)" → its name and its Nepali name */
export const splitName = (name: string): [string, string] => {
  const [title, nepali = ''] = name.split(/ \((?=[\u0900-\u097F])/);
  return [title, nepali.replace(/\)$/, '')];
};

/** The heritage data as cards of one shape, built once. Nothing is rewritten, only arranged. */
export const ARCHIVE: Readonly<Record<HeritageTab, readonly ArchiveEntry[]>> = {
  dances: DANCE_HERITAGE.map((d) => ({
    id: d.id, title: d.name, nepali: d.nameNepali, akkha: d.nameAkkha,
    meta: `${d.originRegion} · ${d.historicalEra}`,
    lead: d.description,
    verses: [d.sampleBhakaVerse],
    facts: [{ label: 'What it means', text: d.culturalSignificance }],
    more: [
      { label: 'How it is danced', text: d.performanceStructure },
      { label: 'Instruments', text: d.instrumentsUsed },
      { label: 'Dress', text: d.attireDescription },
      { label: 'Danced during', text: d.associatedFestivals },
    ],
  })),
  history: MAGARAT_HISTORY.map((h) => ({
    id: h.id, title: h.title, nepali: h.titleNepali,
    meta: `${h.region} · ${h.era}`,
    lead: h.summary,
    facts: h.keyHighlights.map((k) => ({ label: k.label, text: k.value })),
    more: [{ label: 'In detail', text: h.details }],
  })),
  festivals: FESTIVAL_HERITAGE.map((f) => ({
    id: f.id, title: f.name, nepali: f.nameNepali, akkha: f.nameAkkha,
    meta: f.monthTiming,
    lead: f.significance,
    facts: [
      { label: 'Rituals', text: f.rituals },
      { label: 'Food', text: f.specialFoods },
    ],
    more: [
      { label: 'Dances', text: f.associatedDances },
      { label: 'What it teaches', text: f.culturalWisdom },
    ],
  })),
  attire: ATTIRE_HERITAGE.map((a) => ({
    id: a.id, title: a.name, nepali: a.nameNepali,
    meta: WEARER[a.genderCategory],
    lead: a.description,
    facts: [
      { label: 'Made of', text: a.material },
      { label: 'What it means', text: a.symbolism },
      { label: 'Worn', text: a.usageContext },
    ],
  })),
  instruments: INSTRUMENT_HERITAGE.map((n) => ({
    id: n.id, title: n.name, nepali: n.nameNepali,
    meta: capital(n.type),
    lead: n.description,
    facts: [
      { label: 'Magar connection', text: n.magarConnection },
      { label: 'Made of', text: n.materials },
      { label: 'Sound', text: n.acoustics },
    ],
  })),
  culinary: CULINARY_HERITAGE.map((c) => ({
    id: c.id, title: c.name, nepali: c.nameNepali,
    meta: c.festivalOccasion,
    lead: c.description,
    facts: [
      { label: 'Ingredients', text: c.ingredients },
      { label: 'Time', text: c.preparationTime },
      { label: 'What it means', text: c.culturalImportance },
    ],
  })),
  manuscript: FOLKLORE_STORIES.map((s) => {
    const [title, nepali] = splitName(s.title);
    return {
      id: s.id, title, nepali, akkha: s.titleAkkha,
      meta: `${s.originLocation} · ${s.historicalPeriod}`,
      lead: s.summary,
      verses: s.verses.map((v) => ({ akkha: v.akkhaText, roman: v.transliteration, deva: v.devanagariText, english: v.englishText, note: v.shamanicNote })),
      facts: [],
    };
  }),
};
