import { NavTabId } from '../types/navbar';

/** Every screen, in tab-index order (the command index stores positions into this list). */
export const NAV_TAB_IDS: readonly NavTabId[] = [
  'home',
  'words',
  'conversations',
  'lab',
  'dialects',
  'sand',
  'keyboard',
  'library',
  'clans',
  'wardrobe',
  'references',
  'scenes',
  'path',
] as const;

export function isNavTabId(value: unknown): value is NavTabId {
  return typeof value === 'string' && (NAV_TAB_IDS as readonly string[]).includes(value);
}

/** `#/words`, `#words`, `#/WORDS/` → 'words'; anything unknown → 'home'. */
export function parseHash(hash: string): NavTabId {
  const slug = hash.replace(/^#\/?/, '').replace(/\/+$/, '').toLowerCase();
  return isNavTabId(slug) ? slug : 'home';
}

export function toHash(tab: NavTabId): string {
  return tab === 'home' ? '#/' : `#/${tab}`;
}
