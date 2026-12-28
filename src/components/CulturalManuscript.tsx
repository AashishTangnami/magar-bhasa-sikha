import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HERITAGE_TABS } from '../constants/culturalManuscript';
import type { CulturalManuscriptProps, HeritageTab } from '../types/culturalManuscript';
import { ARCHIVE } from '../utils/archive';
import { EntryCard, TopicPills, pill, pillOpen, useOpenCard } from './HeritageCards';

/** Heritage → Archive: seven topics, each a short list of cards that open one at a time. */
export const CulturalManuscript: React.FC<CulturalManuscriptProps> = ({ onSelectTab, className = '' }) => {
  const [topic, setTopic] = useState<HeritageTab>('dances');
  const { openId, setOpenId, toggle } = useOpenCard(ARCHIVE.dances[0].id);

  return (
    <div id="magar-heritage-portal" className={`space-y-5 pb-12 ${className}`}>
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-heading font-black tracking-tight text-ink">Magar heritage</h1>
        <p className="text-sm text-ink-muted">Pick a topic and open a card.</p>
      </header>

      <TopicPills
        topics={HERITAGE_TABS}
        chosen={topic}
        onChoose={(id) => {
          setTopic(id);
          setOpenId(ARCHIVE[id][0].id);
        }}
      />

      <ul className="space-y-3">
        {ARCHIVE[topic].map((entry) => (
          <EntryCard key={entry.id} entry={entry} open={openId === entry.id} onToggle={(title) => toggle(entry.id, title)} />
        ))}
      </ul>

      {topic === 'attire' && (
        <button type="button" onClick={() => onSelectTab('wardrobe')} className={`${pill} ${pillOpen} inline-flex items-center gap-2`}>
          See it worn
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
