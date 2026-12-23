import { Lesson } from '../types';

export const LESSONS: Lesson[] = [
  {
    id: 'lesson-1',
    title: 'The Sacred Glyphs: Akkha Vowels (स्वर वर्ण)',
    titleAkkha: '𑀅𑀓𑁆𑀔 𑀲𑁆𑀯𑀭',
    subtitle: 'Master the ancient 11th-century vowel roots starting with 𑀅 (A) and 𑀆 (Aa)',
    category: 'alphabet',
    level: 1,
    steps: [
      {
        type: 'intro',
        title: 'The Awakening of Akkha Lipi',
        instructions: 'Akkha Lipi (अक्खा मगर लिपि) was inscribed on copper plates, palm leaves, and stone pillars in the 11th century. As an indigenous descendant of the Brahmi script family, every glyph carries balanced geometric resonance and ancient wisdom.',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀅 (A / अ)',
        instructions: 'Draw the letter with your finger, following the numbered stroke guides.',
        glyphId: 'vowel-a',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀆 (Aa / आ)',
        instructions: 'Add the upper right horizontal vowel arm to form the elongated "Aa" vowel.',
        glyphId: 'vowel-aa',
      },
      {
        type: 'quiz',
        title: 'Glyph Recognition Challenge',
        instructions: 'Identify the correct Akkha Lipi character for the sound "Aapa" (Father).',
        quizQuestion: {
          prompt: 'Which Akkha Lipi character represents the initial sound in "Aapa" (आपा)?',
          options: [
            { text: '𑀆 (Aa / आ)', isCorrect: true },
            { text: '𑀅 (A / अ)', isCorrect: false },
            { text: '𑀇 (I / इ)', isCorrect: false },
            { text: '𑀉 (U / उ)', isCorrect: false },
            { text: '𑀓 (Ka / क)', isCorrect: false },
          ],
          explanation: '“Aapa” begins with the long vowel, so it is written with 𑀆 (Aa). 𑀅 is the short A.',
        },
      },
      {
        type: 'match',
        title: 'Match the Sacred Vowels',
        instructions: 'Connect each Akkha Lipi glyph with its Devanagari equivalent.',
        matchPairs: [
          { left: '𑀅 (Akkha)', right: 'अ (Devanagari)', leftAkkha: '𑀅' },
          { left: '𑀆 (Akkha)', right: 'आ (Devanagari)', leftAkkha: '𑀆' },
          { left: '𑀇 (Akkha)', right: 'इ (Devanagari)', leftAkkha: '𑀇' },
          { left: '𑀉 (Akkha)', right: 'उ (Devanagari)', leftAkkha: '𑀉' },
        ],
      },
    ],
  },
  {
    id: 'lesson-2',
    title: 'Consonant Foundations: Ka-Varga (क-वर्ग)',
    titleAkkha: '𑀓 𑀔 𑀕 𑀖 𑀗',
    subtitle: 'Learn the primary guttural consonants: 𑀓 (Ka), 𑀔 (Kha), 𑀕 (Ga), 𑀗 (Nga)',
    category: 'alphabet',
    level: 2,
    steps: [
      {
        type: 'intro',
        title: 'The Throat & Mountain Sounds',
        instructions: 'The Ka-Varga represents guttural sounds echoing the winds through the Himalayan mountain passes of Magarat (Palpa, Rolpa, Pyuthan).',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀓 (Ka / क)',
        instructions: 'Draw the classic symmetrical cross — the vertical central spine intersected by the horizontal crossbar.',
        glyphId: 'cons-ka',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀔 (Kha / ख)',
        instructions: 'Trace 𑀔, the sacred first letter of "Khurpeto" (traditional knife sheath).',
        glyphId: 'cons-kha',
      },
      {
        type: 'quiz',
        title: 'Sound & Meaning Check',
        instructions: 'Which consonant begins the word "Ghalek" (traditional Magar wrap cloth)?',
        quizQuestion: {
          prompt: 'Identify the Akkha character starting "Ghalek" (घालेक):',
          options: [
            { text: '𑀖 (Gha / घ)', isCorrect: true },
            { text: '𑀓 (Ka / क)', isCorrect: false },
            { text: '𑀫 (Ma / म)', isCorrect: false },
            { text: '𑀦 (Na / न)', isCorrect: false },
          ],
          explanation: '𑀖 corresponds to Gha, the initial consonant sound of the traditional Ghalek cloth!',
        },
      },
      {
        type: 'match',
        title: 'Match Consonants to Cultural Words',
        instructions: 'Connect the Akkha character to its traditional Magar item.',
        matchPairs: [
          { left: '𑀔 (Kha)', right: 'Khurpeto (Knife Sheath)', leftAkkha: '𑀔' },
          { left: '𑀖 (Gha)', right: 'Ghalek (Wrap Cloth)', leftAkkha: '𑀖' },
          { left: '𑀓 (Ka)', right: 'Kanchho (Beloved Kin)', leftAkkha: '𑀓' },
          { left: '𑀗 (Nga)', right: 'Nga (I / Self)', leftAkkha: '𑀗' },
        ],
      },
    ],
  },
  {
    id: 'lesson-3',
    title: 'Sacred Greetings & Etiquette (झोर्ले व शिष्टाचार)',
    titleAkkha: '𑀛𑁄𑀭𑁆𑀮𑁂 𑀲𑁂𑀯𑀸',
    subtitle: 'Express deep cultural respect across Dhut, Kham, and Kaike dialects',
    category: 'basics',
    level: 3,
    steps: [
      {
        type: 'intro',
        title: 'The Spirit of "Jhorle"',
        instructions: 'When a Magar says "Jhorle" (झोर्ले), it honors the lineage of ancestors, the soil of Magarat, and the divine nature present in the person before you.',
      },
      {
        type: 'quiz',
        title: 'Dialect Greeting Identification',
        instructions: 'How do speakers greet each other in the high alpine valleys of Rolpa (Kham)?',
        quizQuestion: {
          prompt: 'What is a widely cherished respectful greeting in Magar Kham?',
          options: [
            { text: 'सेवा (Sewa) / झोर्ले (Jhorle)', isCorrect: true },
            { text: 'Hola', isCorrect: false },
            { text: 'Bon Jour', isCorrect: false },
            { text: 'Good Morning', isCorrect: false },
          ],
          explanation: 'In Kham, "सेवा" (Sewa) and "झोर्ले" (Jhorle) are spoken with high warmth and reverence.',
        },
      },
      {
        type: 'match',
        title: 'Match Greetings Across the Trio',
        instructions: 'Pair each dialect with its traditional greeting expression.',
        matchPairs: [
          { left: 'Dhut (Gandaki Valleys)', right: 'झोर्ले (Jhorle) / धेरै झोर्ले', leftAkkha: '𑀛𑁄𑀭𑁆𑀮𑁂' },
          { left: 'Kham (Rolpa / Rukum)', right: 'सेवा (Sewa) / भालो ले', leftAkkha: '𑀲𑁂𑀯𑀸' },
          { left: 'Kaike (Dolpa)', right: 'तासी देलेक (Tashi Delek) / थुजि छे', leftAkkha: '𑀢𑀸𑀲𑀻' },
        ],
      },
    ],
  },
  {
    id: 'lesson-4',
    title: 'Numbers & Celestial Counting (गन्ती व समय)',
    titleAkkha: '𑁧 𑁨 𑁩 𑁪 𑁫',
    subtitle: 'Learn to count 1 to 5 using ancient Akkha digits and Dhut phonetics',
    category: 'basics',
    level: 4,
    steps: [
      {
        type: 'intro',
        title: 'Counting in Akkha Lipi',
        instructions: 'Akkha numerals share roots with ancient inscriptions, representing units of seeds, livestock, and lunar cycles.',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Digit: 𑁧 (Kat / 1)',
        instructions: 'Trace the single upright stroke for "Kat" (One).',
        glyphId: 'num-1',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Digit: 𑁨 (Nhis / 2)',
        instructions: 'Trace the parallel horizontal strokes for "Nhis" (Two).',
        glyphId: 'num-2',
      },
      {
        type: 'match',
        title: 'Match Akkha Numerals',
        instructions: 'Connect the numeral symbol to its spoken word.',
        matchPairs: [
          { left: '𑁧', right: 'Kat (1 / एक)', leftAkkha: '𑁧' },
          { left: '𑁨', right: 'Nhis (2 / दुई)', leftAkkha: '𑁨' },
          { left: '𑁩', right: 'Som (3 / तीन)', leftAkkha: '𑁩' },
          { left: '𑁫', right: 'Banga (5 / पाँच)', leftAkkha: '𑁫' },
        ],
      },
    ],
  },
  {
    id: 'lesson-5',
    title: 'Traditional Attire & Ornaments (घालेक व गहना)',
    titleAkkha: '𑀖𑀸𑀮𑁂𑀓 𑀫𑀼𑀦𑁆𑀤𑁆𑀭𑀻',
    subtitle: 'Discover Ghalek, Mundri, Patuka, and Chaubandi Cholo vocabulary',
    category: 'culture',
    level: 5,
    steps: [
      {
        type: 'intro',
        title: 'Weaving the Cultural Identity',
        instructions: 'Every piece of Magar traditional attire carries deep symbolic meaning: Crimson represents life and bravery, Emerald represents the sacred forest, and Sun Yellow represents the solar deity.',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀫 (Ma / Mundri)',
        instructions: 'Trace the letter 𑀫 for Mundri (the precious gold ring earring).',
        glyphId: 'cons-ma',
      },
      {
        type: 'trace',
        title: 'Trace Akkha Glyph: 𑀧 (Pa / Patuka)',
        instructions: 'Trace the letter 𑀧 for Patuka (the vibrant yellow waist sash).',
        glyphId: 'cons-pa',
      },
      {
        type: 'quiz',
        title: 'Cultural Attire Knowledge',
        instructions: 'What traditional wrap is worn diagonally across the upper body?',
        quizQuestion: {
          prompt: 'Name the iconic hand-woven wrap cloth worn over the Chaubandi Cholo:',
          options: [
            { text: 'घालेक (Ghalek)', isCorrect: true },
            { text: 'पटुका (Patuka)', isCorrect: false },
            { text: 'धुङ्ग्री (Dhugri)', isCorrect: false },
            { text: 'मादल (Madal)', isCorrect: false },
          ],
          explanation: 'The Ghalek (घालेक) is the quintessential diagonal wrap woven on traditional looms.',
        },
      },
    ],
  },
  {
    id: 'lesson-6',
    title: 'Essential Magar Question Words (प्रश्न शब्दहरू)',
    titleAkkha: '𑀧𑁆𑀭𑀰𑁆𑀦 𑀰𑀩𑁆𑀤𑀳𑀭𑀽',
    subtitle: 'Learn Hē (What), Hiké (Why), Kulāk (Where), Su (Who), and Kuncha (How)',
    category: 'basics',
    level: 6,
    steps: [
      {
        type: 'intro',
        title: 'Mastering Magar Inquiries',
        instructions: 'Asking questions is the foundation of Magar conversations: "Hē" (What), "Hiké" (Why), "Kulāk" (Where), "Su" (Who), "Khisnam" (When), and "Kuncha" (How).',
      },
      {
        type: 'quiz',
        title: 'Question Word Identification',
        instructions: 'Test your understanding of question words translated in Wikibooks:',
        quizQuestion: {
          prompt: 'What is the Magar word for "Where" (कुलाक)?',
          promptAkkha: '𑀓𑀼𑀮𑀸𑀓',
          options: [
            { text: 'Kulāk (कुलाक)', akkha: '𑀓𑀼𑀮𑀸𑀓', isCorrect: true },
            { text: 'Hiké (हिके)', akkha: '𑀳𑀺𑀓𑁂', isCorrect: false },
            { text: 'Hē (हे)', akkha: '𑀳𑁂', isCorrect: false },
            { text: 'Su (सु)', akkha: '𑀲𑀼', isCorrect: false },
          ],
          explanation: '"Kulāk" means Where (e.g., "Nāko kulāk dunge?" = Where do you live?).',
        },
      },
      {
        type: 'match',
        title: 'Match Magar Questions with English Meaning',
        instructions: 'Connect each Magar question word to its correct English translation.',
        matchPairs: [
          { left: 'Hē (हे)', right: 'What', leftAkkha: '𑀳𑁂' },
          { left: 'Hiké (हिके)', right: 'Why', leftAkkha: '𑀳𑀺𑀓𑁂' },
          { left: 'Su (सु)', right: 'Who', leftAkkha: '𑀲𑀼' },
          { left: 'Kuncha (कुन्चा)', right: 'How', leftAkkha: '𑀓𑀼𑀦𑁆𑀘𑀸' },
        ],
      },
    ],
  },
  {
    id: 'lesson-7',
    title: 'Daily Magar Conversation (नाको कुन्च ले?)',
    titleAkkha: '𑀦𑀸𑀓𑁄 𑀓𑀼𑀦𑁆𑀘𑀸 𑀮𑁂',
    subtitle: 'Learn to ask names, greetings, well-being, and whereabouts',
    category: 'basics',
    level: 7,
    steps: [
      {
        type: 'intro',
        title: 'Conversational Fluency',
        instructions: 'Wikibooks conversation formula: "Nāko kunchà le?" (How are you?) is replied with "Ngā jherma na le" (I am fine), and "Nāko ārmin hē le?" (What is your name?) is replied with "Ngāko ārmin ... le".',
      },
      {
        type: 'quiz',
        title: 'Greeting & Inquiring',
        instructions: 'How do you ask "How are you?" in Magar language?',
        quizQuestion: {
          prompt: 'Translate "How are you?" into Magar:',
          promptAkkha: '𑀦𑀸𑀓𑁄 𑀓𑀼𑀦𑁆𑀘𑀸 𑀮𑁂',
          options: [
            { text: 'Nāko kunchà le? [नाको कुन्च ले?]', isCorrect: true },
            { text: 'Nāko ārmin hē le? [नाको आर्मिन हे ले?]', isCorrect: false },
            { text: 'Nāko kulāk dunge? [नाको कुलाक दुङे?]', isCorrect: false },
            { text: 'Di tungi [डी तुङ्गी]', isCorrect: false },
          ],
          explanation: '"Nāko kunchà le? [नाको कुन्च ले?]" translates directly to "How are you?".',
        },
      },
      {
        type: 'match',
        title: 'Match Magar Sentences to English',
        instructions: 'Connect common Magar phrases to their English translations.',
        matchPairs: [
          { left: 'Ngā jherma na le', right: 'I am fine / well', leftAkkha: '𑀗𑀸 𑀛𑁂𑀭𑁆𑀫𑀸 𑀦 𑀮𑁂' },
          { left: 'Nāko ārmin hē le?', right: 'What is your name?', leftAkkha: '𑀦𑀸𑀓𑁄 𑀆𑀭𑁆𑀫𑀺𑀦 𑀳𑁂 𑀮𑁂' },
          { left: 'Ngā Palpa lāk dunge', right: 'I live in Palpa', leftAkkha: '𑀗𑀸 𑀧𑀸𑀮𑁆𑀧𑀸 𑀮𑀸𑀓 𑀤𑀼𑀗𑁂' },
          { left: 'Di tungi', right: 'Please drink water', leftAkkha: '𑀟𑀻 𑀢𑀼𑀗𑁆𑀕𑀻' },
        ],
      },
    ],
  },
  {
    id: 'lesson-8',
    title: 'Kinship & Action Verbs (परिवार र क्रियापद)',
    titleAkkha: '𑀧𑀭𑀺𑀯𑀸𑀭 𑀓𑁆𑀭𑀺𑀬𑀸𑀧𑀤',
    subtitle: 'Learn Boi (Father), Mai (Mother), Jyāke (Eat), Tungke (Drink), and Pukke (Go)',
    category: 'kinship',
    level: 8,
    steps: [
      {
        type: 'intro',
        title: 'Family & Essential Verbs',
        instructions: 'Learn the foundational kinship terms: "Boi/Aapa" (Father), "Mai/Aama" (Mother), "Bubu" (Elder brother), "Nani" (Elder sister), alongside daily verbs: "Jyāke" (To eat), "Tungke" (To drink), "Pukke" (To go), and "Rāke" (To come).',
      },
      {
        type: 'match',
        title: 'Match Magar Verbs to English',
        instructions: 'Match the common Magar action verbs to their English meanings.',
        matchPairs: [
          { left: 'Jyāke (ज्याके)', right: 'To eat', leftAkkha: '𑀚𑁆𑀬𑀸𑀓𑁂' },
          { left: 'Tungke (तुङके)', right: 'To drink', leftAkkha: '𑀢𑀼𑀗𑀓𑁂' },
          { left: 'Pukke (पुक्के)', right: 'To go', leftAkkha: '𑀧𑀼𑀓𑁆𑀓𑁂' },
          { left: 'Rāke (राके)', right: 'To come', leftAkkha: '𑀭𑀸𑀓𑁂' },
        ],
      },
      {
        type: 'quiz',
        title: 'Kinship Terminology',
        instructions: 'What is the authentic Magar word for Father?',
        quizQuestion: {
          prompt: 'Which word refers to Father in Magar?',
          promptAkkha: '𑀩𑁄𑀇 / 𑀅𑀧𑀸',
          options: [
            { text: 'Boi / Aapa (बोइ / आपा)', isCorrect: true },
            { text: 'Mai / Aama (माइ / आमा)', isCorrect: false },
            { text: 'Bubu (बुबु)', isCorrect: false },
            { text: 'Jaachha (जाच्छा)', isCorrect: false },
          ],
          explanation: '"Boi / Aapa" is the Magar term for Father, while "Mai / Aama" is Mother.',
        },
      },
    ],
  },
];
