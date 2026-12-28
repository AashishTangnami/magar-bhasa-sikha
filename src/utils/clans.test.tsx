import React from 'react';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { ClanCard, DistrictCard, MagarClansAndDemography, PopulationFigures, ProvinceCard } from '../components/MagarClansAndDemography';
import { CLAN_CUSTOMS, DEMOGRAPHIC_METRICS, DISTRICT_HIGHLIGHTS, MAGAR_CLANS_DATA, PROVINCE_DISTRIBUTION } from '../data/clansAndDemographyData';
import { splitName } from './archive';

const words = (node: React.ReactElement): string =>
  renderToStaticMarkup(node).replace(/<[^>]*>/g, '\n').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const nothing = () => {};

describe('clans page', () => {
  it('keeps every clan and sub-clan with its notes', () => {
    for (const clan of MAGAR_CLANS_DATA) {
      const shown = words(<ClanCard clan={clan} query="" open onToggle={nothing} />);
      const [name, nepali] = splitName(clan.name);
      const wanted = [name, nepali, ...splitName(clan.nameNepali), clan.deityOrKulpuja, clan.historicalRole, clan.description, ...clan.primaryRegions, `${clan.subClans.length} sub-clans`,
        ...clan.subClans.flatMap((s) => [s.name, s.nameNepali, s.historicalRegion ?? '', s.meaningOrNote ?? ''])];
      for (const text of wanted) expect(shown.includes(text), `${clan.id}: ${text}`).toBe(true);
    }
  });

  it('keeps every census figure', () => {
    const figures = words(<PopulationFigures />);
    for (const m of DEMOGRAPHIC_METRICS) for (const text of Object.values(m)) expect(figures.includes(text), text).toBe(true);
    for (const p of PROVINCE_DISTRIBUTION) {
      const shown = words(<ProvinceCard province={p} open onToggle={nothing} />);
      for (const text of [p.province, p.provinceNepali, p.population.toLocaleString('en'), `${p.percentage}%`, p.notes, ...p.keyDistricts]) expect(shown.includes(text), text).toBe(true);
    }
    for (const d of DISTRICT_HIGHLIGHTS) {
      const shown = words(<DistrictCard district={d} open onToggle={nothing} />);
      for (const text of [...splitName(d.district), d.province, d.magarPercentage, d.magarPopulation, ...d.prominentClans]) expect(shown.includes(text), text).toBe(true);
    }
    expect(CLAN_CUSTOMS).toHaveLength(3);
  });

  it('shows which sub-clan a search found', () => {
    const thapa = MAGAR_CLANS_DATA[0];
    const shown = words(<ClanCard clan={thapa} query="gaha" open onToggle={nothing} />);
    expect(shown).toContain('Found in this clan');
    expect(shown.indexOf('Gaha')).toBeLessThan(shown.indexOf('58 sub-clans'));
  });

  it('has the same quiet look as the Archive', () => {
    const page = readFileSync('src/components/MagarClansAndDemography.tsx', 'utf8');
    expect(page).not.toMatch(/text-xs|amber-|stone-/);
    expect(page).toContain("from './HeritageCards'");
    expect(words(<MagarClansAndDemography />)).not.toContain('Kaike\n');
  });
});
