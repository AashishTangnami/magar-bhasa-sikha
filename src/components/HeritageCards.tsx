import React, { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ArchiveEntry, ArchiveFact } from '../types/culturalManuscript';

/** Shared by Archive and Clans: topic buttons, and cards that open one at a time. */

export const pill = 'min-h-11 shrink-0 whitespace-nowrap px-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer';
export const pillChosen = 'bg-ink text-surface-1 border-ink';
export const pillOpen = 'bg-surface-1 text-ink border-line hover:border-line-strong';

export function TopicPills<T extends string>({ topics, chosen, onChoose }: {
  topics: readonly { readonly id: T; readonly label: string }[];
  chosen: T;
  onChoose: (id: T) => void;
}) {
  return (
    <div role="group" aria-label="Topics" className="-mx-4 px-4 py-0.5 flex gap-1.5 overflow-x-auto sm:mx-0 sm:px-0 sm:flex-wrap">
      {topics.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={chosen === id} onClick={() => onChoose(id)} className={`${pill} ${chosen === id ? pillChosen : pillOpen}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Which card is open. Opening one closes the one above it; the title just tapped stays where it was. */
export function useOpenCard(first: string | null) {
  const [openId, setOpenId] = useState(first);
  const tapped = useRef<{ title: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!tapped.current) return;
    const { title, top } = tapped.current;
    tapped.current = null;
    window.scrollBy({ top: title.getBoundingClientRect().top - top, behavior: 'instant' });
  }, [openId]);
  const toggle = (id: string, title: HTMLElement) => {
    tapped.current = { title, top: title.getBoundingClientRect().top };
    setOpenId(openId === id ? null : id);
  };
  return { openId, setOpenId, toggle };
}

export interface CardState {
  open: boolean;
  onToggle: (title: HTMLElement) => void;
}

export const OpenCard: React.FC<CardState & {
  id: string;
  title: string;
  nepali: string;
  /** A figure or short line that shows while the card is closed */
  note?: string;
  children: React.ReactNode;
}> = ({ id, title, nepali, note, open, onToggle, children }) => (
  <li className={`rounded-2xl border bg-surface-1 ${open ? 'border-line-strong' : 'border-line'}`}>
    <h2>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`card-${id}`}
        onClick={(e) => onToggle(e.currentTarget)}
        className="w-full min-h-11 p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
      >
        <span className="min-w-0">
          <span className="block font-heading font-bold text-xl leading-snug word-primary">{title}</span>
          <span className="block mt-0.5 text-base word-deva">{nepali}</span>
          {note && <span className="block mt-1 font-sans text-sm text-ink-muted tabular-nums">{note}</span>}
        </span>
        <ChevronDown className={`w-5 h-5 shrink-0 text-ink-subtle transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
    </h2>
    {open && <div id={`card-${id}`} className="px-5 pb-6 space-y-5">{children}</div>}
  </li>
);

export const Facts: React.FC<{ facts: readonly ArchiveFact[] }> = ({ facts }) => (
  <dl className="space-y-4">
    {facts.map(({ label, text }) => (
      <div key={label}>
        <dt className="text-sm font-semibold text-ink">{label}</dt>
        <dd className="mt-1 text-base text-ink-muted leading-relaxed">
          {typeof text === 'string' ? text : (
            <ul className="list-disc pl-5 space-y-1">
              {text.map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}
        </dd>
      </div>
    ))}
  </dl>
);

export const Lead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-story text-lg text-ink leading-relaxed">{children}</p>
);

/** Longer extras, folded away until wanted */
export const More: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <details className="group">
    <summary className="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-ink cursor-pointer list-none [&::-webkit-details-marker]:hidden">
      {label}
      <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="pt-2">{children}</div>
  </details>
);

/** A whole card written from one archive record */
export const EntryCard: React.FC<CardState & { entry: ArchiveEntry }> = ({ entry, open, onToggle }) => (
  <OpenCard id={entry.id} title={entry.title} nepali={entry.nepali} open={open} onToggle={onToggle}>
    {(entry.akkha || entry.meta) && (
      <div className="space-y-1">
        {entry.akkha && <p className="text-lg word-akkha">{entry.akkha}</p>}
        {entry.meta && <p className="text-sm text-ink-muted">{entry.meta}</p>}
      </div>
    )}
    <Lead>{entry.lead}</Lead>
    {entry.verses?.map((verse) => (
      <blockquote key={verse.akkha} className="border-l-2 border-line-strong pl-4 space-y-1">
        <p className="text-lg leading-relaxed word-akkha">{verse.akkha}</p>
        <p className="text-base word-primary">{verse.roman}</p>
        <p className="text-base word-deva">{verse.deva}</p>
        <p className="pt-1 font-story text-base text-ink-muted leading-relaxed">{verse.english}</p>
        {verse.note && <p className="pt-1 text-sm text-ink-muted leading-relaxed">{verse.note}</p>}
      </blockquote>
    ))}
    {entry.facts.length > 0 && <Facts facts={entry.facts} />}
    {entry.more && <More label="More details"><Facts facts={entry.more} /></More>}
  </OpenCard>
);
