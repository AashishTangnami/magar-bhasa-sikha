import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('mobile-first layout holds from a 320px phone up', () => {
  it('a safe-area-aware thumb dock serves every width (no side rail)', () => {
    const src = read('src/components/AppShell.tsx');
    expect(src.includes('env(safe-area-inset-bottom)')).toBe(true);
    expect(/<nav[^>]*aria-label="Primary"/.test(src)).toBe(true);
    expect(/<nav[^>]*md:hidden/.test(src), 'dock must not hide on wider screens').toBe(false);
    expect(src.includes('<aside'), 'no sidebar').toBe(false);
  });

  it('shell controls are at least 44px', () => {
    const src = read('src/components/AppShell.tsx');
    expect(src.includes('min-h-11 min-w-11')).toBe(true);
    expect(src.includes('w-8 h-8')).toBe(false);
  });

  it('section tabs scroll horizontally with snap instead of wrapping', () => {
    const src = read('src/components/AppShell.tsx');
    expect(src.includes('overflow-x-auto')).toBe(true);
    expect(src.includes('snap-x')).toBe(true);
  });

  it('no text smaller than 12px anywhere in the UI', () => {
    const dir = resolve(process.cwd(), 'src/components');
    for (const f of readdirSync(dir)) {
      if (!statSync(resolve(dir, f)).isFile()) continue;
      const src = read(`src/components/${f}`);
      expect(/text-\[(8|9|10|11)px\]/.test(src), `${f} has sub-12px text`).toBe(false);
    }
  });

  it('filter rows and stats wrap instead of widening the page', () => {
    const words = read('src/components/MagarWordsLearner.tsx');
    const dialects = read('src/components/DialectMatrix.tsx');
    expect(words.includes('{/* Filter Dropdowns and View Controls */}\n            <div className="flex flex-wrap')).toBe(true);
    expect(dialects.includes('{/* Filter Dropdowns and View Controls */}\n          <div className="flex flex-wrap')).toBe(true);
  });

  it('dropdowns wrap at a readable width instead of squeezing to "All C…"', () => {
    for (const rel of ['src/components/MagarWordsLearner.tsx', 'src/components/DialectMatrix.tsx']) {
      const src = read(rel);
      expect(src.includes('flex-1 min-w-0 sm:flex-none min-h-11'), rel).toBe(false);
      expect(src.includes('flex-1 min-w-[9rem] sm:flex-none min-h-11'), rel).toBe(true);
    }
  });

  it('Trace Script tabs stack English over Nepali on phones instead of overlapping', () => {
    const src = read('src/components/SandTracingCanvas.tsx');
    expect(src.includes('min-w-0 min-h-11 py-1.5 rounded-lg transition-colors flex flex-col sm:flex-row')).toBe(true);
  });

  it('vocabulary cards stack the Akkha word under the text on phones', () => {
    const src = read('src/components/MagarWordsLearner.tsx');
    expect(src.includes('flex flex-wrap items-center justify-between gap-x-4 gap-y-2 select-none')).toBe(true);
    expect(src.includes('max-sm:w-full max-sm:justify-between')).toBe(true);
  });
});
