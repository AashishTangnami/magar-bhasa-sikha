export type WordsLearnerTab =
  | 'explorer'
  | 'flashcards'
  | 'practice'
  | 'builder'
  | 'dialogue';

export type PracticeMode = 'mcq' | 'script' | 'match';

export type ViewMode = 'split' | 'grid' | 'list';

export interface MagarWordsLearnerProps {
  /** The learner knows or wants to keep this word: it joins the words the family asks about */
  onKeepWord?: (wordId: string) => void;
  className?: string;
  /** Index into WIKIBOOKS_MAGAR_VOCABULARY to open in the dossier (from global search / word of the day) */
  focusWordIndex?: number;
}

export interface VocabCategory {
  id: string;
  label: string;
  labelNp: string;
  icon: string;
}

export interface PartOfSpeechOption {
  id: string;
  label: string;
}

export interface SentencePuzzle {
  targetEnglish: string;
  targetNepali: string;
  correctWords: string[];
  deva: string;
  akkha: string;
  scrambled: string[];
  explanation: string;
}
