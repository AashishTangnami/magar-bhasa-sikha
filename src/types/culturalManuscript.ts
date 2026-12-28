import type { NavTabId } from './navbar';

export interface CulturalManuscriptProps {
  onSelectTab: (tab: NavTabId) => void;
  className?: string;
}

export type HeritageTab =
  | 'dances'
  | 'history'
  | 'festivals'
  | 'attire'
  | 'instruments'
  | 'culinary'
  | 'manuscript';

export interface HeritageTabItem {
  id: HeritageTab;
  label: string;
}

export interface ArchiveVerse {
  akkha: string;
  roman: string;
  deva: string;
  english: string;
  note?: string;
}

export interface ArchiveFact {
  label: string;
  /** One text, or a list of short ones */
  text: string | readonly string[];
}

/** One card of the archive; the same shape for every topic */
export interface ArchiveEntry {
  id: string;
  title: string;
  nepali: string;
  akkha?: string;
  /** Where and when, or what kind of thing it is */
  meta?: string;
  lead: string;
  verses?: readonly ArchiveVerse[];
  facts: readonly ArchiveFact[];
  /** Kept behind "More details" */
  more?: readonly ArchiveFact[];
}
