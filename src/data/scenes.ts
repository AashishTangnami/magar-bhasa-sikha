/**
 * Illustrated learning scenes. Language comes only from wikibooksVocabulary and conversationsData;
 * cultural notes are drawn from heritageData, folkloreData and the conversation scenario, so a scene
 * adds a place and an order to existing material rather than new claims.
 */
export interface SceneHotspot {
  readonly id: string;
  readonly vocabId: string;
  /** What the learner taps, in English ("the hearth fire") */
  readonly object: string;
  /** lucide icon name used in picture-choice tasks */
  readonly icon:
    | 'Sun'
    | 'Mountain'
    | 'House'
    | 'Flame'
    | 'Droplets'
    | 'UserRound'
    | 'Moon'
    | 'Waves'
    | 'Soup'
    | 'Music'
    | 'Hand'
    | 'Ear'
    | 'Crown'
    | 'MoonStar'
    | 'Eye'
    | 'Amphora'
    | 'Shirt'
    | 'PawPrint'
    | 'Coins';
  /** Centre of the tap target, as % of the art box */
  readonly x: number;
  readonly y: number;
  /** One-line cultural note shown with the word */
  readonly note: string;
}

export type SceneExercise =
  | { readonly kind: 'find'; readonly vocabId: string; readonly hotspotId: string }
  | { readonly kind: 'meaning'; readonly vocabId: string; readonly options: readonly string[] }
  | { readonly kind: 'akkha'; readonly vocabId: string; readonly options: readonly string[] }
  | { readonly kind: 'fill'; readonly vocabId: string; readonly options: readonly string[] };

/**
 * A spoken line for scenes without a dialogue scenario: the line is a real vocabulary example sentence,
 * and the learner picks the reply that fits from real words or sentences.
 */
export interface SceneExchange {
  readonly speaker: string;
  readonly role: string;
  /** Vocabulary id whose exampleSentence is spoken */
  readonly lineVocabId: string;
  readonly replies: readonly { readonly vocabId: string; readonly fits: boolean; readonly why: string }[];
}

export interface LearningScene {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly titleNepali: string;
  readonly setting: string;
  readonly intro: string;
  readonly hotspots: readonly SceneHotspot[];
  /** Talk step source (exactly one): a CONVERSATION_SCENARIOS id, exchanges built from vocabulary
   *  sentences, or a FOLKLORE_STORIES id whose verses the learner reads and understands */
  readonly conversationId?: string;
  readonly exchanges?: readonly SceneExchange[];
  readonly verseStoryId?: string;
  /** Step label for the Talk step ("Talk", "Sing", "Bargain") */
  readonly talkLabel: string;
  /** Who the learner sits with in the Talk step */
  readonly talkHeading: string;
  readonly exercises: readonly SceneExercise[];
  readonly keepsake: {
    readonly source: { readonly type: 'attire' | 'festival' | 'dance' | 'scenario'; readonly id: string };
    readonly title: string;
    readonly line: string;
  };
  /** Label for the Discover step's primary action */
  readonly discoverDoneLabel: string;
}

export const SCENES: readonly LearningScene[] = [
  {
    id: 'scene-morning',
    number: 1,
    title: 'Morning in the village',
    titleNepali: 'गाउँको बिहानी',
    setting: 'Dawn · a courtyard in the Magar hills',
    intro:
      'The sun is climbing over the ridge. Smoke rises from the hearth, water runs at the spout, and Aba Chandra is already sitting by the fire. Look around: everything here has a Magar name.',
    hotspots: [
      {
        id: 'sun',
        vocabId: 'wb-sun',
        object: 'the rising sun',
        icon: 'Sun',
        x: 76,
        y: 20,
        note: 'The Sorathi epic begins facing east, towards the rising sun, to honour the ancestral elders.',
      },
      {
        id: 'mountain',
        vocabId: 'wb-mountain',
        object: 'the snowy ridge',
        icon: 'Mountain',
        x: 34,
        y: 26,
        note: 'The Dhami’s Simi-Bhume chant calls on the spirits of the high mountains and the soil to protect every hearth.',
      },
      {
        id: 'house',
        vocabId: 'wb-house',
        object: 'the house',
        icon: 'House',
        x: 22,
        y: 58,
        note: 'A guest is welcomed in with “Zha lāk rāi!”: please come inside the house.',
      },
      {
        id: 'fire',
        vocabId: 'wb-fire',
        object: 'the hearth fire',
        icon: 'Flame',
        x: 49,
        y: 82,
        note: 'Welcoming a guest at the hearth begins with “Jhorle”, and tea is offered before any question about the journey.',
      },
      {
        id: 'mother',
        vocabId: 'wb-mother',
        object: 'the mother in her Ghalek',
        icon: 'UserRound',
        x: 74,
        y: 62,
        note: 'Her shawl is a Ghalek. Its Dhaka borders are said to tell the stories of the river valleys.',
      },
      {
        id: 'water',
        vocabId: 'wb-water',
        object: 'the water spout',
        icon: 'Droplets',
        x: 91,
        y: 74,
        note: '“Di tungi!”, please drink water, is one of the first kindnesses offered to a visitor. A stream is Di-gang.',
      },
    ],
    conversationId: 'morning_hearth_greeting',
    talkLabel: 'Talk',
    talkHeading: 'Aba Chandra',
    discoverDoneLabel: 'Sit by the fire with Aba Chandra',
    exercises: [
      { kind: 'find', vocabId: 'wb-fire', hotspotId: 'fire' },
      { kind: 'meaning', vocabId: 'wb-mountain', options: ['wb-water', 'wb-mountain', 'wb-sun'] },
      { kind: 'akkha', vocabId: 'wb-house', options: ['wb-fire', 'wb-mother', 'wb-house'] },
      { kind: 'fill', vocabId: 'wb-mother', options: ['wb-mother', 'wb-water', 'wb-sun'] },
      { kind: 'find', vocabId: 'wb-water', hotspotId: 'water' },
      { kind: 'meaning', vocabId: 'wb-sun', options: ['wb-sun', 'wb-fire', 'wb-house'] },
      { kind: 'fill', vocabId: 'wb-water', options: ['wb-house', 'wb-water', 'wb-fire'] },
    ],
    keepsake: {
      source: { type: 'attire', id: 'attire-ghalek' },
      title: 'The Ghalek’s Dhaka border',
      line: 'You met Mai in her Ghalek this morning. Keep its border with you on the path.',
    },
  },
  {
    id: 'scene-maghe',
    number: 2,
    title: 'The Maghe Sankranti feast',
    titleNepali: 'माघे सङ्क्रान्तिको भोज',
    setting: 'Dusk · the 1st of Magh, home for the festival',
    intro:
      'You have come home for Maghe Sankranti. This morning the family bathed at the river confluence; now the moon is rising, the feast is laid on the straw mat, Nani has arrived with a woven gift, and Boi is ready to give the elders’ blessing.',
    hotspots: [
      {
        id: 'moon',
        vocabId: 'wb-moon',
        object: 'the rising moon',
        icon: 'Moon',
        x: 20,
        y: 18,
        note: 'Chhān means both moon and month. Maghe Sankranti falls on the 1st of Magh, in mid-January.',
      },
      {
        id: 'river',
        vocabId: 'wb-river',
        object: 'the river confluence',
        icon: 'Waves',
        x: 62,
        y: 54,
        note: 'The festival begins with a dawn bath at sacred river confluences such as Ridi, Devghat and Beni.',
      },
      {
        id: 'feast',
        vocabId: 'wb-food',
        object: 'the feast on leaf plates',
        icon: 'Soup',
        x: 50,
        y: 84,
        note: 'Fresh Batuk (black-lentil fritters), sweet Tarul and Sel Roti are made for the day. A guest is told “Chyā jyāi!”: please eat.',
      },
      {
        id: 'sister',
        vocabId: 'wb-elder-sister',
        object: 'Nani with her woven gift',
        icon: 'UserRound',
        x: 80,
        y: 62,
        note: 'Sisters bring specially woven gifts and fermented delicacies to their brothers and maternal uncles.',
      },
      {
        id: 'brother',
        vocabId: 'wb-younger-brother',
        object: 'Bhaai waiting by the plate',
        icon: 'UserRound',
        x: 34,
        y: 72,
        note: 'Maghe Sankranti marks the turn of winter and the reunion of the community: everyone comes home.',
      },
      {
        id: 'father',
        vocabId: 'wb-father',
        object: 'Boi giving the blessing',
        icon: 'UserRound',
        x: 14,
        y: 64,
        note: 'The elders give Aashish, blessings for prosperity, health and courage in the year ahead.',
      },
    ],
    talkLabel: 'Talk',
    talkHeading: 'Nani and Mai',
    exchanges: [
      {
        speaker: 'Nani',
        role: 'Your elder sister, at the gate',
        lineVocabId: 'wb-house',
        replies: [
          { vocabId: 'wb-to-go', fits: false, why: '“Ngā puknga le” means you are taking your leave, but you have only just arrived.' },
          { vocabId: 'wb-thank-you', fits: true, why: '' },
        ],
      },
      {
        speaker: 'Mai',
        role: 'Your mother, by the straw mat',
        lineVocabId: 'wb-to-sit',
        replies: [
          { vocabId: 'wb-yes', fits: true, why: '' },
          { vocabId: 'wb-where', fits: false, why: '“Nāko kulāk pukcha?” asks where she is going, but she is offering you a seat.' },
        ],
      },
      {
        speaker: 'Mai',
        role: 'Serving the feast',
        lineVocabId: 'wb-food',
        replies: [
          { vocabId: 'wb-how-much', fits: false, why: '“Isko mol khyak le?” asks the price, as at the bazaar. This is the family feast.' },
          { vocabId: 'wb-thank-you', fits: true, why: '' },
        ],
      },
    ],
    discoverDoneLabel: 'Join Nani and Mai on the mat',
    exercises: [
      { kind: 'find', vocabId: 'wb-moon', hotspotId: 'moon' },
      { kind: 'meaning', vocabId: 'wb-river', options: ['wb-moon', 'wb-river', 'wb-food'] },
      { kind: 'akkha', vocabId: 'wb-elder-sister', options: ['wb-father', 'wb-younger-brother', 'wb-elder-sister'] },
      { kind: 'fill', vocabId: 'wb-food', options: ['wb-food', 'wb-water', 'wb-moon'] },
      { kind: 'find', vocabId: 'wb-younger-brother', hotspotId: 'brother' },
      { kind: 'meaning', vocabId: 'wb-moon', options: ['wb-sun', 'wb-river', 'wb-moon'] },
      { kind: 'fill', vocabId: 'wb-father', options: ['wb-mother', 'wb-father', 'wb-food'] },
    ],
    keepsake: {
      source: { type: 'festival', id: 'festival-maghe-sankranti' },
      title: 'A Maghe Sankranti blessing',
      line: 'You came home, sat on the straw mat and ate with your family. Carry Boi’s Aashish into the new season.',
    },
  },
  {
    id: 'scene-sorathi',
    number: 3,
    title: 'A Sorathi night',
    titleNepali: 'सोरठी नाचको रात',
    setting: 'Night · an autumn courtyard, firelit',
    intro:
      'It is one of the autumn nights of Sorathi. The courtyard is lit by fire, the Madal player has begun, and the lead dancer steps out in her Sirbandi and Mundri while the whole village watches. Tonight the epic of Queen Sorathi is sung again.',
    hotspots: [
      {
        id: 'night',
        vocabId: 'wb-night',
        object: 'the night sky',
        icon: 'MoonStar',
        x: 82,
        y: 16,
        note: 'Sorathi runs through the night: sixteen acts and sixteen Madal rhythms, performed over fifteen autumn nights.',
      },
      {
        id: 'dancer',
        vocabId: 'wb-to-dance',
        object: 'the lead dancer',
        icon: 'Music',
        x: 50,
        y: 64,
        note: 'Sorathi is the grandest dance-drama of Magar folklore, the saga of King Jaysingha and the virtuous Queen Sorathi.',
      },
      {
        id: 'head',
        vocabId: 'wb-head',
        object: 'the Sirbandi on her head',
        icon: 'Crown',
        x: 50,
        y: 27,
        note: 'Lead dancers in Sorathi and Maruni wear the Sirbandi, a gold forehead tiara of royal grace.',
      },
      {
        id: 'ear',
        vocabId: 'wb-ear',
        object: 'the grandmother’s Mundri',
        icon: 'Ear',
        x: 82,
        y: 59,
        note: 'Her Mundri earrings will one day pass to her granddaughter: Mundri are inherited from grandmother to granddaughter.',
      },
      {
        id: 'hands',
        vocabId: 'wb-hand',
        object: 'the Madal player’s hands',
        icon: 'Hand',
        x: 18,
        y: 76,
        note: 'The Madal has two heads: the small right head slaps high, the large left head booms deep. Hands play both.',
      },
      {
        id: 'eyes',
        vocabId: 'wb-eye',
        object: 'the watching village',
        icon: 'Eye',
        x: 30,
        y: 41,
        note: '“Mik chhyāke”: to see with your eyes. The verses are sung by the whole village chorus.',
      },
    ],
    verseStoryId: 'story-sorathi',
    talkLabel: 'Sing',
    talkHeading: 'The village chorus',
    discoverDoneLabel: 'Listen to the epic',
    exercises: [
      { kind: 'find', vocabId: 'wb-hand', hotspotId: 'hands' },
      { kind: 'meaning', vocabId: 'wb-eye', options: ['wb-ear', 'wb-eye', 'wb-hand'] },
      { kind: 'akkha', vocabId: 'wb-to-dance', options: ['wb-to-dance', 'wb-night', 'wb-head'] },
      { kind: 'fill', vocabId: 'wb-hand', options: ['wb-head', 'wb-ear', 'wb-hand'] },
      { kind: 'find', vocabId: 'wb-ear', hotspotId: 'ear' },
      { kind: 'meaning', vocabId: 'wb-head', options: ['wb-head', 'wb-hand', 'wb-night'] },
      { kind: 'fill', vocabId: 'wb-eye', options: ['wb-eye', 'wb-to-dance', 'wb-ear'] },
    ],
    keepsake: {
      source: { type: 'dance', id: 'dance-sorathi' },
      title: 'The sixteen beats of Sorathi',
      line: 'You watched the dance, read the epic in Akkha Lipi and understood its verses. Keep its rhythm with you.',
    },
  },
  {
    id: 'scene-bazaar',
    number: 4,
    title: 'At the haat bazaar',
    titleNepali: 'गाउँको हाट बजार',
    setting: 'Market day · a mountain fair',
    intro:
      'The weekly haat is bustling. Dhan Maya, a weaver and beekeeper, has spread out wild forest honey and handspun wool cloth. A goat waits to be sold, coins change hands, and a dog wanders between the stalls.',
    hotspots: [
      {
        id: 'seller',
        vocabId: 'wb-woman',
        object: 'Dhan Maya, the weaver',
        icon: 'UserRound',
        x: 56,
        y: 50,
        note: 'Dhan Maya is a weaver and beekeeper. She calls you “Bai”; you answer her respectfully as “Didi”.',
      },
      {
        id: 'honey',
        vocabId: 'wb-how-much',
        object: 'the honey jar',
        icon: 'Amphora',
        x: 40,
        y: 74,
        note: '“Isko mol khyak le?” asks the price. In the Magarat, bargaining is done with gentle camaraderie.',
      },
      {
        id: 'cloth',
        vocabId: 'wb-red',
        object: 'the red handspun cloth',
        icon: 'Shirt',
        x: 72,
        y: 74,
        note: 'Giring is red. Beside the honey she sells handspun wool cloth, and praising the craft earns warm respect.',
      },
      {
        id: 'goat',
        vocabId: 'wb-goat',
        object: 'the goat',
        icon: 'PawPrint',
        x: 14,
        y: 72,
        note: 'Rā is goat. Both heads of the Madal drum are made from goat hide.',
      },
      {
        id: 'coin',
        vocabId: 'wb-num-1',
        object: 'the coins on the cloth',
        icon: 'Coins',
        x: 56,
        y: 86,
        note: 'Kat is one. “Kat mana” is one mana jar of honey, the way the price is asked here.',
      },
      {
        id: 'dog',
        vocabId: 'wb-dog',
        object: 'the dog between the stalls',
        icon: 'PawPrint',
        x: 88,
        y: 86,
        note: 'Chā is dog. “Chā bhūke.” means the dog barks.',
      },
    ],
    conversationId: 'village_haat_bazaar',
    talkLabel: 'Bargain',
    talkHeading: 'Dhan Maya',
    discoverDoneLabel: 'Ask Dhan Maya about the honey',
    exercises: [
      { kind: 'find', vocabId: 'wb-goat', hotspotId: 'goat' },
      { kind: 'meaning', vocabId: 'wb-dog', options: ['wb-red', 'wb-dog', 'wb-num-1'] },
      { kind: 'akkha', vocabId: 'wb-woman', options: ['wb-woman', 'wb-goat', 'wb-red'] },
      { kind: 'fill', vocabId: 'wb-dog', options: ['wb-goat', 'wb-woman', 'wb-dog'] },
      { kind: 'find', vocabId: 'wb-num-1', hotspotId: 'coin' },
      { kind: 'fill', vocabId: 'wb-how-much', options: ['wb-how-much', 'wb-num-1', 'wb-red'] },
      { kind: 'meaning', vocabId: 'wb-red', options: ['wb-goat', 'wb-num-1', 'wb-red'] },
    ],
    keepsake: {
      source: { type: 'scenario', id: 'village_haat_bazaar' },
      title: 'The good manners of the haat',
      line: 'You praised the honey, asked the price politely and counted in Magar. That is how a bargain is made in the hills.',
    },
  },
];

/** Scenes still being written, shown as invitations so the path ahead is visible */
export const UPCOMING_SCENES: readonly { id: string; title: string; titleNepali: string; hook: string }[] = [
  {
    id: 'scene-bhume',
    title: 'Bhume Parva',
    titleNepali: 'भूमे पर्व',
    hook: 'Mid-June: the Kham Magar festival of Mother Earth, held before the monsoon sowing.',
  },
  {
    id: 'scene-chandi',
    title: 'Chandi Purnima',
    titleNepali: 'चण्डी पूर्णिमा',
    hook: 'The spring full moon, when the herds climb to the alpine pastures (Ubhauli).',
  },
];
