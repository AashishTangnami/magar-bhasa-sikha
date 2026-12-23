import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, CornerDownLeft, Search, X } from 'lucide-react';
import { NavTabId } from '../types/navbar';
import { NavIcon } from './AppShell';
import {
  buildCommandIndex,
  queryCommandIndex,
  describeCommand,
  COMMAND_KIND_WORD,
  COMMAND_RESULT_LIMIT,
} from '../utils/command-index';

// Built once on first import (the palette chunk loads with the shell)
const INDEX = buildCommandIndex();
const RESULTS = new Uint32Array(COMMAND_RESULT_LIMIT);

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTabId, wordId?: number) => void;
}

/** Global search across every screen and the vocabulary: full-screen on phones, dialog from sm up. */
export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const n = queryCommandIndex(INDEX, query, RESULTS);
    const views = new Array(n);
    for (let i = 0; i < n; i++) {
      views[i] = { record: RESULTS[i], isWord: INDEX.kinds[RESULTS[i]] === COMMAND_KIND_WORD, ...describeCommand(INDEX, RESULTS[i]) };
    }
    return views as Array<ReturnType<typeof describeCommand> & { record: number; isWord: boolean }>;
  }, [query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    onNavigate(r.tab, r.isWord ? INDEX.refs[r.record] : undefined);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Tab') {
      // Keep focus inside the dialog
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>('input, button');
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const hasQuery = query.trim() !== '';
  const firstWord = results.findIndex((r) => r.isWord);

  return createPortal(
    <div className="fixed inset-0 z-50 flex sm:items-start justify-center sm:pt-[12vh] sm:px-6" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-label="Close search"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px] animate-fade cursor-default"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="relative w-full h-dvh sm:h-auto sm:max-h-[70vh] sm:max-w-xl flex flex-col bg-surface-2 text-ink sm:rounded-3xl sm:border border-line shadow-float animate-fade sm:animate-pop pt-[env(safe-area-inset-top)] overflow-hidden"
      >
        <div className="flex items-center gap-1 px-2 sm:px-3 h-16 border-b border-line shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="sm:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-ink-muted"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <Search className="hidden sm:block w-5 h-5 mx-2 text-ink-subtle shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            enterKeyHint="go"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search words, Devanagari, sections…"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-activedescendant={results[active] ? `command-opt-${active}` : undefined}
            className="flex-1 min-w-0 h-11 bg-transparent text-base text-ink focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-ink-subtle hover:text-ink"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:inline text-xs text-ink-subtle border border-line rounded-md px-1.5 py-0.5 mr-1">Esc</kbd>
        </div>

        <ul
          ref={listRef}
          id="command-results"
          role="listbox"
          aria-label="Results"
          className="flex-1 overflow-y-auto overscroll-contain p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          {results.length === 0 && (
            <li className="px-4 py-12 text-center">
              <div className="text-sm font-semibold text-ink">No matches for “{query.trim()}”</div>
              <div className="text-xs text-ink-muted mt-1">Try English, romanised Magar, or Devanagari.</div>
            </li>
          )}
          {results.map((r, i) => (
            <React.Fragment key={r.record}>
              {i === 0 && (
                <li role="presentation" className="px-3 pt-2 pb-1 text-xs font-semibold text-ink-subtle">
                  {r.isWord ? 'Words' : hasQuery ? 'Sections' : 'Jump to'}
                </li>
              )}
              {i > 0 && i === firstWord && (
                <li role="presentation" className="px-3 pt-3 pb-1 text-xs font-semibold text-ink-subtle">
                  Words
                </li>
              )}
              <li
                id={`command-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => choose(i)}
                className={`min-h-14 flex items-center gap-3 px-3 py-2 rounded-2xl cursor-pointer ${
                  i === active ? 'bg-accent-soft' : ''
                }`}
              >
                <span
                  className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center border border-line ${
                    r.isWord ? 'bg-surface-1 font-akkha text-lg word-akkha' : 'bg-surface-1 text-accent'
                  }`}
                >
                  {r.isWord ? Array.from(r.akkha ?? '')[0] : <NavIcon name={r.iconName} className="w-5 h-5" />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold word-primary truncate">{r.title}</span>
                  <span className="block text-xs word-deva truncate">{r.subtitle}</span>
                </span>
                {i === active && (
                  <CornerDownLeft className="hidden sm:block w-4 h-4 text-ink-subtle shrink-0" aria-hidden="true" />
                )}
              </li>
            </React.Fragment>
          ))}
        </ul>
      </div>
    </div>,
    document.body
  );
};
