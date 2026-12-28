import { NavTabId } from '../types/navbar';
import { MagarWordEntry } from '../data/wikibooksVocabulary';

export type WorkspaceId = 'home' | 'learn' | 'script' | 'heritage';

export interface WorkspaceSubTab {
  readonly id: NavTabId;
  readonly label: string;
  readonly nepaliLabel: string;
  readonly iconName: string;
  readonly description?: string;
  /** Reached from the footer and search, not from the section tabs */
  readonly footerOnly?: boolean;
}

export interface WorkspaceConfig {
  readonly id: WorkspaceId;
  readonly label: string;
  readonly nepaliLabel: string;
  readonly iconName: string;
  readonly description: string;
  readonly tabs: readonly NavTabId[];
  readonly subTabs: readonly WorkspaceSubTab[];
  readonly defaultTab: NavTabId;
}

/**
 * The four destinations of the bottom tab bar (phones) and side rail (md+).
 * Every screen belongs to exactly one destination; sub-sections render as a segmented row.
 */
export const WORKSPACES: readonly WorkspaceConfig[] = [
  {
    id: 'home',
    label: 'Home',
    nepaliLabel: 'घर',
    iconName: 'Home',
    description: 'The family courtyard: meet words where they live, and remember them with the family.',
    tabs: ['home'] as const,
    subTabs: [{ id: 'home', label: 'Courtyard', nepaliLabel: 'आँगन', iconName: 'Home' }],
    defaultTab: 'home',
  },
  {
    id: 'learn',
    label: 'Learn',
    nepaliLabel: 'सिकाइ',
    iconName: 'Languages',
    description: 'Learn inside illustrated village scenes, then practise with lessons and dialogues. The word library and dialect comparison are there for lookup.',
    tabs: ['scenes', 'lab', 'conversations', 'words', 'dialects'] as const,
    subTabs: [
      { id: 'scenes', label: 'Scenes', nepaliLabel: 'दृश्य', iconName: 'Sunrise' },
      { id: 'lab', label: 'Lessons', nepaliLabel: 'पाठ अभ्यास', iconName: 'BookOpen' },
      { id: 'conversations', label: 'Dialogues', nepaliLabel: 'दैनिक कुराकानी', iconName: 'MessageSquare' },
      { id: 'words', label: 'Word library', nepaliLabel: 'शब्दावली', iconName: 'Languages' },
      { id: 'dialects', label: 'Dialects', nepaliLabel: 'भाषिका तुलना', iconName: 'Compass' },
    ],
    defaultTab: 'scenes',
  },
  {
    id: 'script',
    label: 'Script',
    nepaliLabel: 'अक्खा लिपि',
    iconName: 'Edit3',
    description: 'Trace Akkha Lipi in sand and type it on the virtual keyboard.',
    tabs: ['sand', 'keyboard'] as const,
    subTabs: [
      { id: 'sand', label: 'Trace', nepaliLabel: 'बालुवा रेखाङ्कन', iconName: 'Edit3' },
      { id: 'keyboard', label: 'Keyboard', nepaliLabel: 'भर्चुअल किबोर्ड', iconName: 'Keyboard' },
    ],
    defaultTab: 'sand',
  },
  {
    id: 'heritage',
    label: 'Heritage',
    nepaliLabel: 'सम्पदा',
    iconName: 'ScrollText',
    description: 'The Roots Path, dances, history, clans and traditional attire.',
    tabs: ['path', 'library', 'clans', 'wardrobe', 'references'] as const,
    subTabs: [
      { id: 'path', label: 'Roots Path', nepaliLabel: 'जराको बाटो', iconName: 'Route' },
      { id: 'library', label: 'Archive', nepaliLabel: 'सम्पदा र नृत्य', iconName: 'ScrollText' },
      { id: 'clans', label: 'Clans', nepaliLabel: 'थर र जनसङ्ख्या', iconName: 'Users' },
      { id: 'wardrobe', label: 'Attire', nepaliLabel: 'परम्परागत भेषभूषा', iconName: 'Crown' },
      { id: 'references', label: 'Sources', nepaliLabel: 'स्रोत तथा ग्रन्थसूची', iconName: 'Bookmark', footerOnly: true },
    ],
    defaultTab: 'path',
  },
] as const;

/**
 * Maps any NavTabId to its parent WorkspaceId.
 */
export function getWorkspaceForTab(tab: NavTabId): WorkspaceId {
  for (const workspace of WORKSPACES) {
    if (workspace.tabs.includes(tab)) {
      return workspace.id;
    }
  }
  return 'home';
}

/** The sub-sections shown as tabs at the top of a destination */
export const sectionTabs = (workspace: WorkspaceConfig): readonly WorkspaceSubTab[] => workspace.subTabs.filter((sub) => !sub.footerOnly);

/** The sub-section config (label, Nepali label, icon) for a tab. */
export function getSubTab(tab: NavTabId): WorkspaceSubTab {
  for (const workspace of WORKSPACES) {
    for (const sub of workspace.subTabs) {
      if (sub.id === tab) return sub;
    }
  }
  return WORKSPACES[0].subTabs[0];
}

/**
 * Formats vocabulary metadata as clean unboxed text with typographic separators.
 * Enforces Zero-Pill Discipline: no static pill capsules or bordered chips.
 */
export function formatVocabWordMetadata(entry: MagarWordEntry): string {
  const parts: string[] = [];
  if (entry.partOfSpeech) parts.push(entry.partOfSpeech);
  if (entry.category) parts.push(entry.category);
  if (entry.phonetic) parts.push(`/${entry.phonetic}/`);
  return parts.join(' · ');
}
