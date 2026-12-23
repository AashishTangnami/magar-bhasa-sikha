import { DialectId, UserStats } from '../types';
import { RecallBook } from '../utils/recall';
import { NavTabId } from './navbar';

export type AppTabId = NavTabId;

export interface MagarHomeIntroProps {
  onSelectTab: (tab: NavTabId) => void;
  userStats: UserStats;
  onSelectDialect: (dialect: DialectId) => void;
  /** Words met so far and when each is asked again */
  recall: RecallBook;
  onMeetWord: (key: string) => void;
  onAnswerWord: (key: string, correct: boolean) => void;
  onOpenScene: (sceneId: string) => void;
}

export interface LearningModule {
  id: AppTabId;
  title: string;
  nepali: string;
  tag: string;
  iconName: string;
  summary: string;
}

export interface SampleAkkhaGlyph {
  char: string;
  roman: string;
  deva: string;
  meaning: string;
}

export interface CulturalFactItem {
  title: string;
  nepali: string;
  desc: string;
  tag: string;
}
