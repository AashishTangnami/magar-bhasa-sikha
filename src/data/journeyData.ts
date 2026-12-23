import { NavTabId } from '../types/navbar';

/**
 * The Roots Path: Magar heritage told as chapters. Every story line is drawn from facts already in
 * heritageData / folkloreData / wikibooksVocabulary, so the path adds narrative order, not new claims.
 */
export type ChapterRuleKind = 'read' | 'glyphs' | 'lessons';

export interface JourneyChapter {
  readonly id: string;
  /** Roman numeral shown on the trail */
  readonly numeral: string;
  readonly era: string;
  readonly title: string;
  readonly titleNepali: string;
  /** One line shown on the trail card */
  readonly hook: string;
  /** Story paragraphs shown on the manuscript leaf */
  readonly story: readonly string[];
  /** Vocabulary ids (WIKIBOOKS_MAGAR_VOCABULARY) taught in context */
  readonly sealIds: readonly string[];
  /** Where "Begin practice" leads */
  readonly tab: NavTabId;
  readonly practiceLabel: string;
  /** Completion rule: reading the story, or reading plus traced glyphs / finished lessons */
  readonly rule: { readonly kind: ChapterRuleKind; readonly count: number };
}

export const JOURNEY_CHAPTERS: readonly JourneyChapter[] = [
  {
    id: 'ch-origins',
    numeral: 'I',
    era: 'Early medieval to 18th century',
    title: 'Where the rivers meet',
    titleNepali: 'बाह्र र अठार मगरात',
    hook: 'Twelve kingdoms by the Kali Gandaki, eighteen in the western highlands.',
    story: [
      'Long before the hills were one country, the Magar people governed themselves in two great confederations. East of the Kali Gandaki river lay the Barha Magarat, the Twelve Magarat: Palpa, Gulmi, Arghakhanchi, Tanahun, Gorkha, Lamjung and their neighbours, home mostly to speakers of Magar Dhut.',
      'Further west, in Rolpa, Rukum, Pyuthan and the surrounding valleys, lay the Athara Magarat, the Eighteen. It is the heartland of the Kham Magar and Kaike peoples, where village elders kept the oral epics and the Simi-Bhume rites of forest and soil.',
      'The words on this path were carried down through these hills: across rivers, up mountain ridges, from spring to spring.',
    ],
    sealIds: ['wb-river', 'wb-mountain', 'wb-water'],
    tab: 'library',
    practiceLabel: 'Explore the heritage archive',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-jhorle',
    numeral: 'II',
    era: 'Every day, every village',
    title: 'Jhorle: the first word',
    titleNepali: 'झोर्ले: पहिलो शब्द',
    hook: 'A Magar conversation opens with a greeting of respect.',
    story: [
      'A Magar conversation begins with Jhorle, a greeting of respect. The old songs keep it too: “Brothers and sisters greet with sacred Jhorle; our songs weave the eternal thread of Magar heritage.”',
      'Say it aloud, learn how to give thanks, then try a short everyday dialogue in your dialect.',
    ],
    sealIds: ['wb-hello', 'wb-thank-you'],
    tab: 'conversations',
    practiceLabel: 'Try a daily dialogue',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-letters',
    numeral: 'III',
    era: 'Circa 11th century onward',
    title: 'Letters on copper and birch bark',
    titleNepali: 'अक्खा लिपि',
    hook: 'The Magar script, engraved on copper plates and stone.',
    story: [
      'Akkha Lipi is the indigenous writing system of the Magar people. It was engraved on copper plates and stone inscriptions and written on sacred birch-bark scrolls, carrying royal decrees, land grants and herbal knowledge.',
      'Today it is being revived with new typefaces, primers and calligraphy. Take up the ink brush and trace three letters to finish this chapter.',
    ],
    sealIds: ['wb-sun'],
    tab: 'sand',
    practiceLabel: 'Trace with the ink brush',
    rule: { kind: 'glyphs', count: 3 },
  },
  {
    id: 'ch-hearth',
    numeral: 'IV',
    era: 'Home and kin',
    title: 'Words of the hearth',
    titleNepali: 'घर र चुलो',
    hook: 'Mother, father, home and fire: the words a child hears first.',
    story: [
      'A language lives longest at home. These are the words spoken around the fire while food is cooked and the day in the terraced fields is planned: mother, father, house, hearth.',
      'Step into a courtyard at dawn: find these words in the scene, sit with Aba Chandra by the fire, and keep what you learn.',
    ],
    sealIds: ['wb-mother', 'wb-father', 'wb-house', 'wb-fire'],
    tab: 'scenes',
    practiceLabel: 'Enter the morning courtyard',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-sorathi',
    numeral: 'V',
    era: '12th–14th century oral tradition',
    title: 'The Epic of Sorathi',
    titleNepali: 'सोरठी महागाथा',
    hook: 'King Jaysingha, the golden swans of the Gandaki, and Queen Sorathi.',
    story: [
      'The grandest epic in the Magar canon is sung in autumn across Tanahun, Palpa and the Gorkha hills. It tells the tale of King Jaysingha, the golden swans of the Gandaki, and Queen Sorathi.',
      'It opens facing east: “The sun rises golden over the Gandaki peaks; crimson rhododendrons bloom across the sacred ridges as the Madal strikes.”',
      'Read the verses in Akkha Lipi, Devanagari and English in the folklore manuscript.',
    ],
    sealIds: ['wb-sun', 'wb-mountain'],
    tab: 'library',
    practiceLabel: 'Read the epic',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-dialects',
    numeral: 'VI',
    era: 'Three branches, one people',
    title: 'Dhut, Kham and Kaike',
    titleNepali: 'ढुट, खाम र काइके',
    hook: 'One people, three ways of speaking.',
    story: [
      'The Twelve Magarat spoke mostly Magar Dhut. The highland Eighteen became the heartland of Kham and Kaike. The same water, the same hearth and the same greeting can sound different from one valley to the next.',
      'Compare words side by side across all three, then choose the dialect you want to follow.',
    ],
    sealIds: ['wb-water'],
    tab: 'dialects',
    practiceLabel: 'Compare the dialects',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-clans',
    numeral: 'VII',
    era: 'Ancestral lineages',
    title: 'The thread of the Thar',
    titleNepali: 'थर र वंश',
    hook: 'Seven principal clans and their many branches.',
    story: [
      'Magar kinship is woven from ancient clan lineages, the Thars. The seven principal clans are Thapa, Rana, Ale, Pun, Roka, Gharti and Budhamagar. Each branches into many sub-clans, each with its own ancestral deity and duties.',
      'Ancestral shrines are kept in the home villages, where the clan gathers for Kul Puja. Find where each lineage lives today.',
    ],
    sealIds: ['wb-son', 'wb-daughter'],
    tab: 'clans',
    practiceLabel: 'Trace the clans',
    rule: { kind: 'read', count: 0 },
  },
  {
    id: 'ch-elders',
    numeral: 'VIII',
    era: 'Practice',
    title: 'Lessons of the elders',
    titleNepali: 'पाठ अभ्यास',
    hook: 'Short lessons that put the words you have met to work.',
    story: [
      'You have heard the stories. Now put the language to work. Each lesson takes a few minutes of matching, recall and choosing the right word.',
      'Finish three lessons to complete this chapter.',
    ],
    sealIds: ['wb-hello'],
    tab: 'lab',
    practiceLabel: 'Open the lessons',
    rule: { kind: 'lessons', count: 3 },
  },
  {
    id: 'ch-attire',
    numeral: 'IX',
    era: 'When the Madal begins',
    title: 'Mundri, Ghalek and Sirbandi',
    titleNepali: 'परम्परागत भेषभूषा',
    hook: 'What the dancers wear when the Madal drum begins.',
    story: [
      '“Queen Sorathi glides to the rhythmic cadence of the Madal drum; the hems of her Ghalek ripple like river waves.” Dancers wear Mundri gold earrings and Sirbandi crowns that catch the firelight.',
      'Mundri are passed down from grandmother to granddaughter. Dress the figure in them and see how each piece is worn.',
    ],
    sealIds: ['wb-mother'],
    tab: 'wardrobe',
    practiceLabel: 'Dress your avatar',
    rule: { kind: 'read', count: 0 },
  },
];

const RULE_KIND_CODE: Record<ChapterRuleKind, number> = { read: 0, glyphs: 1, lessons: 2 };

/** Unlock rules compiled once into parallel typed arrays (SoA) for the per-render state pass. */
export const CHAPTER_RULE_KIND = new Uint8Array(JOURNEY_CHAPTERS.length);
export const CHAPTER_RULE_COUNT = new Uint8Array(JOURNEY_CHAPTERS.length);
for (let i = 0; i < JOURNEY_CHAPTERS.length; i++) {
  CHAPTER_RULE_KIND[i] = RULE_KIND_CODE[JOURNEY_CHAPTERS[i].rule.kind];
  CHAPTER_RULE_COUNT[i] = JOURNEY_CHAPTERS[i].rule.count;
}
