import { NavTabId } from '../types/navbar';
import { WIKIBOOKS_MAGAR_VOCABULARY } from '../data/wikibooksVocabulary';
import { WORKSPACES, WorkspaceSubTab } from './ui-makeover';
import { NAV_TAB_IDS } from './hash-route';
import { buildSearchIndex, matchSearchIndex } from './search-index';

export const COMMAND_KIND_MODULE = 0;
export const COMMAND_KIND_WORD = 1;
export const COMMAND_RESULT_LIMIT = 20;

/** Extra search words per screen so people find it by the names they already know. */
const MODULE_KEYWORDS: Partial<Record<NavTabId, string>> = {
  home: 'start courtyard family home recall words',
  path: 'roots path progress chapters history',
  scenes: 'scene village morning courtyard learn story hearth',
  words: 'vocabulary explorer flashcards dictionary words phrases',
  conversations: 'daily dialogue conversation speaking chat',
  lab: 'lesson lab challenges quiz practice',
  dialects: 'dialect matrix compare dhut kham kaike',
  sand: 'trace script sand canvas calligraphy writing akkha lipi',
  keyboard: 'virtual keyboard type unicode akkha',
  library: 'heritage dances folklore history festivals manuscripts music food',
  clans: 'clans demography thar population provinces',
  wardrobe: 'avatar wardrobe attire clothing jewellery mundri',
  references: 'references sources bibliography citations archives',
};

interface ModuleRecord {
  sub: WorkspaceSubTab;
  workspaceLabel: string;
}

const MODULE_RECORDS: ModuleRecord[] = [];
for (const ws of WORKSPACES) {
  for (const sub of ws.subTabs) MODULE_RECORDS.push({ sub, workspaceLabel: ws.label });
}

/**
 * Flat SoA index over screens + vocabulary, built once.
 * Record i: kinds[i] (module/word), targets[i] (position in NAV_TAB_IDS), refs[i] (row in its source list).
 * `mask` is reused on every query so typing allocates nothing per record.
 */
export interface CommandIndex {
  readonly kinds: Uint8Array;
  readonly targets: Uint8Array;
  readonly refs: Uint16Array;
  readonly haystack: readonly string[];
  readonly mask: Uint8Array;
  readonly moduleCount: number;
}

export function buildCommandIndex(): CommandIndex {
  const moduleCount = MODULE_RECORDS.length;
  const total = moduleCount + WIKIBOOKS_MAGAR_VOCABULARY.length;
  const kinds = new Uint8Array(total);
  const targets = new Uint8Array(total);
  const refs = new Uint16Array(total);
  const wordsTarget = NAV_TAB_IDS.indexOf('words');

  for (let i = 0; i < moduleCount; i++) {
    kinds[i] = COMMAND_KIND_MODULE;
    targets[i] = NAV_TAB_IDS.indexOf(MODULE_RECORDS[i].sub.id);
    refs[i] = i;
  }
  for (let w = 0; w < WIKIBOOKS_MAGAR_VOCABULARY.length; w++) {
    const i = moduleCount + w;
    kinds[i] = COMMAND_KIND_WORD;
    targets[i] = wordsTarget;
    refs[i] = w;
  }

  const moduleHay = buildSearchIndex(MODULE_RECORDS, (m) => [
    m.sub.label,
    m.sub.nepaliLabel,
    m.workspaceLabel,
    MODULE_KEYWORDS[m.sub.id],
  ]);
  const wordHay = buildSearchIndex(WIKIBOOKS_MAGAR_VOCABULARY, (w) => [
    w.english,
    w.nepali,
    w.magarRoman,
    w.magarDeva,
    w.phonetic,
  ]);

  return {
    kinds,
    targets,
    refs,
    haystack: moduleHay.concat(wordHay),
    mask: new Uint8Array(total),
    moduleCount,
  };
}

/**
 * Writes matching record indices into `out` (modules first, then words) and returns how many.
 * An empty query lists the screens only.
 */
export function queryCommandIndex(index: CommandIndex, query: string, out: Uint32Array): number {
  const limit = Math.min(out.length, COMMAND_RESULT_LIMIT);
  matchSearchIndex(index.haystack, query, index.mask);
  const searchWords = query.trim() !== '';
  let n = 0;
  for (let i = 0; i < index.kinds.length && n < limit; i++) {
    if (index.mask[i] === 0) continue;
    if (!searchWords && index.kinds[i] === COMMAND_KIND_WORD) break;
    out[n++] = i;
  }
  return n;
}

export interface CommandView {
  readonly tab: NavTabId;
  readonly title: string;
  readonly subtitle: string;
  readonly akkha?: string;
  readonly iconName: string;
}

/** Display fields for one record; called only for the visible result slice. */
export function describeCommand(index: CommandIndex, i: number): CommandView {
  const tab = NAV_TAB_IDS[index.targets[i]];
  if (index.kinds[i] === COMMAND_KIND_MODULE) {
    const m = MODULE_RECORDS[index.refs[i]];
    return { tab, title: m.sub.label, subtitle: m.sub.nepaliLabel, iconName: m.sub.iconName };
  }
  const w = WIKIBOOKS_MAGAR_VOCABULARY[index.refs[i]];
  return {
    tab,
    title: w.english,
    subtitle: `${w.magarRoman} · ${w.magarDeva}`,
    akkha: w.magarAkkha,
    iconName: 'Languages',
  };
}
