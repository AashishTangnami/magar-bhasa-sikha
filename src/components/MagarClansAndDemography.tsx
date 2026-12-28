import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Search, X } from 'lucide-react';
import {
  CLAN_CUSTOMS, DEMOGRAPHIC_METRICS, DISTRICT_HIGHLIGHTS, DistrictHighlight, MAGAR_CLANS_DATA, MagarClan, PROVINCE_DISTRIBUTION,
  ProvinceDistribution, SubClan, WIKIPEDIA_MAGAR_CLANS_SOURCE,
} from '../data/clansAndDemographyData';
import { useSafeTimeout } from '../hooks/useSafeTimeout';
import type { ClanDemographyTab, MagarClansAndDemographyProps } from '../types/clansAndDemography';
import { splitName } from '../utils/archive';
import { matchSearchIndex } from '../utils/search-index';
import { CLAN_SEARCH_INDEX } from '../utils/search-indexes';
import { normalizeSearchQuery } from '../utils/uiux-laws';
import { CardState, EntryCard, Facts, Lead, More, OpenCard, TopicPills, useOpenCard } from './HeritageCards';

const TOPICS = [
  { id: 'clans', label: 'Clans' },
  { id: 'demographics', label: 'Population' },
  { id: 'customs', label: 'Customs' },
] as const satisfies readonly { id: ClanDemographyTab; label: string }[];

const FIRST_CARD: Record<ClanDemographyTab, string> = {
  clans: MAGAR_CLANS_DATA[0].id,
  demographics: PROVINCE_DISTRIBUTION[0].province,
  customs: CLAN_CUSTOMS[0].id,
};

/** Sub-clans we can say something about come first, then the names alone in two columns */
const SubClans: React.FC<{ subClans: readonly SubClan[] }> = ({ subClans }) => {
  const described = subClans.filter((s) => s.meaningOrNote || s.historicalRegion);
  const named = subClans.filter((s) => !s.meaningOrNote && !s.historicalRegion);
  return (
    <div className="space-y-5">
      {described.length > 0 && (
        <ul className="space-y-4">
          {described.map((sub) => (
            <li key={sub.name}>
              <p className="text-base font-semibold word-primary">
                {sub.name} <span className="font-normal word-deva">{sub.nameNepali}</span>
              </p>
              <p className="text-sm text-ink-muted">{sub.historicalRegion}</p>
              <p className="text-base text-ink-muted leading-relaxed">{sub.meaningOrNote}</p>
            </li>
          ))}
        </ul>
      )}
      {named.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
          {named.map((sub) => (
            <li key={sub.name} className="min-w-0 break-words text-base word-primary">
              {sub.name} <span className="block text-sm word-deva">{sub.nameNepali}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const CopyClan: React.FC<{ clan: MagarClan }> = ({ clan }) => {
  const [copied, setCopied] = useState(false);
  const timers = useSafeTimeout();
  const copy = () => {
    navigator.clipboard.writeText(`${clan.name} (${clan.nameNepali})
Primary Dialect: ${clan.primaryDialect}
Regions: ${clan.primaryRegions.join(', ')}
Deity / Kulpuja: ${clan.deityOrKulpuja}
Sub-Clans (${clan.subClans.length}): ${clan.subClans.map((s) => `${s.name} (${s.nameNepali})`).join(', ')}`).then(() => {
      setCopied(true);
      timers.schedule('copied', () => setCopied(false), 2000);
    }, () => {});
  };
  return (
    <button type="button" onClick={copy} className="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer">
      {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
};

export const ClanCard: React.FC<CardState & { clan: MagarClan; query: string }> = ({ clan, query, open, onToggle }) => {
  const [title, nepali] = splitName(clan.name);
  const [fullNepali, about] = splitName(clan.nameNepali);
  const needle = normalizeSearchQuery(query);
  const found = needle
    ? clan.subClans.filter((s) => [s.name, s.nameNepali, s.meaningOrNote].some((text) => text && normalizeSearchQuery(text).includes(needle)))
    : [];
  return (
    <OpenCard id={clan.id} title={title} nepali={nepali} open={open} onToggle={onToggle}>
      {found.length > 0 && (
        <section className="border-l-2 border-line-strong pl-4 space-y-3">
          <h3 className="font-sans text-sm font-semibold text-ink">Found in this clan</h3>
          <SubClans subClans={found} />
        </section>
      )}
      <p className="text-base word-deva">
        {fullNepali !== nepali && <span className="block">{fullNepali}</span>}
        {about}
      </p>
      <Lead>{clan.description}</Lead>
      <Facts
        facts={[
          { label: 'Historical role', text: clan.historicalRole },
          { label: 'Deities and Kulpuja', text: clan.deityOrKulpuja },
          { label: 'Main districts', text: clan.primaryRegions.join(', ') },
          { label: 'Language branch', text: clan.primaryDialect },
        ]}
      />
      <More label={`${clan.subClans.length} sub-clans`}>
        <SubClans subClans={clan.subClans} />
      </More>
      <CopyClan clan={clan} />
    </OpenCard>
  );
};

export const PopulationFigures: React.FC = () => (
  <dl className="rounded-2xl border border-line bg-surface-1 px-5 divide-y divide-line">
    {DEMOGRAPHIC_METRICS.map((m) => (
      <div key={m.title} className="py-5">
        <dt className="text-sm font-semibold text-ink">
          {m.title}
          <span className="block font-normal word-deva">{m.titleNepali}</span>
        </dt>
        <dd className="mt-1">
          <span className="block font-heading font-bold text-2xl text-ink tabular-nums">{m.value}</span>
          <span className="block text-sm text-ink-muted">{m.subtitle}</span>
          <span className="block text-sm text-ink-muted">{m.badge}</span>
        </dd>
      </div>
    ))}
  </dl>
);

export const ProvinceCard: React.FC<CardState & { province: ProvinceDistribution }> = ({ province: p, open, onToggle }) => (
  <OpenCard
    id={p.province} title={p.province} nepali={p.provinceNepali} note={`${p.population.toLocaleString('en')} · ${p.percentage}%`} open={open} onToggle={onToggle}
  >
    <div className="h-1.5 rounded-full bg-parchment overflow-hidden" aria-hidden="true">
      <div className="h-full rounded-full bg-accent-strong" style={{ width: `${p.percentage}%` }} />
    </div>
    <Lead>{p.notes}</Lead>
    <Facts facts={[{ label: 'Main districts', text: p.keyDistricts }]} />
  </OpenCard>
);

export const DistrictCard: React.FC<CardState & { district: DistrictHighlight }> = ({ district: d, open, onToggle }) => {
  const [title, nepali] = splitName(d.district);
  return (
    <OpenCard id={d.district} title={title} nepali={nepali} note={d.magarPercentage} open={open} onToggle={onToggle}>
      <Facts
        facts={[
          { label: 'Magar population', text: d.magarPopulation },
          { label: 'Province', text: d.province },
          { label: 'Main clans', text: d.prominentClans },
        ]}
      />
    </OpenCard>
  );
};

/** Heritage → Clans: the clans and their sub-clans, where Magar people live, and family customs. */
export const MagarClansAndDemography: React.FC<MagarClansAndDemographyProps> = ({ className = '' }) => {
  const [topic, setTopic] = useState<ClanDemographyTab>('clans');
  const [query, setQuery] = useState('');
  const { openId, setOpenId, toggle } = useOpenCard(FIRST_CARD.clans);
  const maskRef = useRef(new Uint8Array(MAGAR_CLANS_DATA.length));

  const clans = useMemo(() => {
    matchSearchIndex(CLAN_SEARCH_INDEX, query, maskRef.current);
    return MAGAR_CLANS_DATA.filter((_, i) => maskRef.current[i] === 1);
  }, [query]);

  // The first clan found opens by itself, so the answer is on screen while typing
  const search = (text: string) => {
    setQuery(text);
    matchSearchIndex(CLAN_SEARCH_INDEX, text, maskRef.current);
    setOpenId(MAGAR_CLANS_DATA[maskRef.current.indexOf(1)]?.id ?? null);
  };
  const card = (id: string): CardState => ({ open: openId === id, onToggle: (title) => toggle(id, title) });

  return (
    <div id="magar-clans-demography-page" className={`space-y-5 pb-12 ${className}`}>
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-heading font-black tracking-tight text-ink">Magar clans</h1>
        <p className="text-sm text-ink-muted">Pick a topic and open a card.</p>
      </header>

      <TopicPills
        topics={TOPICS}
        chosen={topic}
        onChoose={(id) => {
          setTopic(id);
          setQuery('');
          setOpenId(FIRST_CARD[id]);
        }}
      />

      {topic === 'clans' && (
        <>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Find your clan"
              aria-label="Search clans"
              className="min-h-12 w-full pl-12 pr-12 rounded-2xl border border-line bg-surface-1 text-base text-ink placeholder:text-ink-subtle focus:border-line-strong"
            />
            {query && (
              <button type="button" onClick={() => search('')} aria-label="Clear search" className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer">
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
          {clans.length > 0 ? (
            <ul className="space-y-3">
              {clans.map((clan) => <ClanCard key={clan.id} clan={clan} query={query} {...card(clan.id)} />)}
            </ul>
          ) : (
            <p role="status" className="py-6 text-base text-ink-muted">No clan found. Try another spelling, such as Gaha, गाहा or Sinjali.</p>
          )}
          <p className="text-sm text-ink-muted">
            Sub-clan names compiled from{' '}
            <a href={WIKIPEDIA_MAGAR_CLANS_SOURCE} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">Wikipedia · Magars</a>{' '}
            (CC BY-SA 4.0).
          </p>
        </>
      )}

      {topic === 'demographics' && (
        <>
          <PopulationFigures />
          <section className="space-y-3 pt-3">
            <h2 className="font-heading font-bold text-xl text-ink">
              By province <span className="block font-normal text-base word-deva">प्रदेशगत वितरण</span>
            </h2>
            <p className="text-sm text-ink-muted">National Census of Nepal 2021 (राष्ट्रिय जनगणना २०७८). The share is of all Magar people in Nepal.</p>
            <ul className="space-y-3">
              {PROVINCE_DISTRIBUTION.map((p) => <ProvinceCard key={p.province} province={p} {...card(p.province)} />)}
            </ul>
          </section>
          <section className="space-y-3 pt-3">
            <h2 className="font-heading font-bold text-xl text-ink">
              By district <span className="block font-normal text-base word-deva">प्रमुख मगर बाहुल्य जिल्लाहरू</span>
            </h2>
            <p className="text-sm text-ink-muted">Districts where many Magar people live. The share is of the district’s people.</p>
            <ul className="space-y-3">
              {DISTRICT_HIGHLIGHTS.map((d) => <DistrictCard key={d.district} district={d} {...card(d.district)} />)}
            </ul>
          </section>
        </>
      )}

      {topic === 'customs' && (
        <ul className="space-y-3">
          {CLAN_CUSTOMS.map((entry) => <EntryCard key={entry.id} entry={entry} {...card(entry.id)} />)}
        </ul>
      )}
    </div>
  );
};
