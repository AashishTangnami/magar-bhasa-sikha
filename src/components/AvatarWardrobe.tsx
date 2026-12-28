import React, { useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { ATTIRE_HERITAGE } from '../data/heritageData';
import type { AvatarItem } from '../types';
import { AvatarWardrobeProps } from '../types/avatarWardrobe';
import { WorldStage } from './WorldStage';

const PEOPLE = [
  { id: 'woman', label: 'Her dress' },
  { id: 'man', label: 'His dress' },
] as const;
type Wearer = AvatarItem['wearer'];

const shortName = (item: AvatarItem): string => item.name.split(' (')[0];
const pill = 'min-h-11 shrink-0 whitespace-nowrap px-4 rounded-full text-sm font-semibold border transition-colors cursor-pointer';
const chosen = 'bg-ink text-surface-1 border-ink';
const open = 'bg-surface-1 text-ink border-line hover:border-line-strong';

/** Magar dress on two people in a courtyard. Pick a piece to see it closely, take it off or put it on. */
export const AvatarWardrobe: React.FC<AvatarWardrobeProps> = ({ avatarItems, onToggleEquip, className = '' }) => {
  const [wearer, setWearer] = useState<Wearer>('woman');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [back, setBack] = useState(false);
  const [mode, setMode] = useState<'loading' | 'world' | 'drawing'>('loading');

  const pieces = avatarItems.filter((item) => item.wearer === wearer);
  const picked = pieces.find((item) => item.id === pickedId);
  const archive = picked && ATTIRE_HERITAGE.find((entry) => entry.id === picked.heritageId);
  const hidden = useMemo(() => avatarItems.filter((item) => !item.isEquipped).map((item) => item.id), [avatarItems]);
  const missing = pieces.filter((item) => !item.isEquipped);
  const live = mode !== 'drawing';

  const pick = (item: AvatarItem) => {
    setPickedId(item.id);
    setBack(false);
    if (!item.isEquipped) onToggleEquip(item);
  };
  const stepBack = () => {
    setPickedId(null);
    setBack(false);
  };

  return (
    <div id="cultural-avatar-wardrobe" className={`space-y-5 pb-12 ${className}`}>
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-heading font-black tracking-tight text-ink">Magar attire</h1>
        <p className="text-sm text-ink-muted">{live ? 'Pick a piece to see it closely. Drag to turn them around.' : 'Pick a piece to read about it.'}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Whose dress" className="flex gap-2">
          {PEOPLE.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={wearer === id} onClick={() => { setWearer(id); stepBack(); }} className={`${pill} ${wearer === id ? chosen : open}`}>
              {label}
            </button>
          ))}
        </div>
        {live && (
          <button type="button" aria-pressed={back} onClick={() => setBack(!back)} aria-label="Turn around" className={`${pill} ${open} ml-auto flex items-center gap-2`}>
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span className="max-[360px]:hidden">Turn</span>
          </button>
        )}
      </div>

      <WorldStage
        set="attire"
        part="day"
        label="A woman and a man in Magar dress, standing in a courtyard in front of a round house"
        fallbackScene="attire"
        pins={[]}
        focus={pickedId ?? wearer}
        hidden={hidden}
        spin={back ? Math.PI : 0}
        onMode={setMode}
        className={`relative w-full ${live ? 'aspect-[4/5] sm:aspect-[16/11]' : 'aspect-[4/3]'} rounded-2xl border border-line`}
      />

      <div role="group" aria-label="Pieces" className="-mx-4 px-4 py-0.5 flex gap-2 overflow-x-auto sm:mx-0 sm:px-0 sm:flex-wrap">
        <button type="button" aria-pressed={!picked} onClick={stepBack} className={`${pill} ${picked ? open : chosen}`}>
          Whole dress
        </button>
        {pieces.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={picked?.id === item.id}
            onClick={() => pick(item)}
            className={`${pill} ${picked?.id === item.id ? chosen : open} ${item.isEquipped || !live ? '' : 'border-dashed opacity-70'}`}
          >
            {shortName(item)}
          </button>
        ))}
      </div>

      {picked ? (
        <section aria-live="polite" className="rounded-2xl border border-line bg-surface-1 p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-heading font-bold text-xl word-primary">
              {shortName(picked)}
              <span className="block font-devanagari font-normal text-base word-deva">{picked.nepaliName}</span>
            </h2>
            {live && (
              <button type="button" onClick={() => onToggleEquip(picked)} className={`${pill} ${open}`}>
                {picked.isEquipped ? 'Take off' : 'Put on'}
              </button>
            )}
          </div>
          <p className="text-base text-ink leading-relaxed">{picked.description}</p>
          {archive && (
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div>
                <dt className="font-semibold text-ink">Made of</dt>
                <dd className="text-ink-muted leading-relaxed">{archive.material}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Worn</dt>
                <dd className="text-ink-muted leading-relaxed">{archive.usageContext}</dd>
              </div>
            </dl>
          )}
        </section>
      ) : (
        live && missing.length > 0 && (
          <button type="button" onClick={() => missing.forEach(onToggleEquip)} className={`${pill} ${open}`}>
            Put everything on
          </button>
        )
      )}
    </div>
  );
};
