import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('accessible, mobile-first app shell', () => {
  it('offers a skip link to the main landmark', () => {
    const app = read('src/App.tsx');
    expect(app.includes('Skip to content')).toBe(true);
    expect(app.includes('id="main-content"')).toBe(true);
  });

  it('marks the current destination and labels navigation landmarks', () => {
    const shell = read('src/components/AppShell.tsx');
    expect(shell.includes('aria-current')).toBe(true);
    expect(shell.includes('aria-label="Primary"')).toBe(true);
  });

  it('uses real buttons, never clickable divs, in the shell', () => {
    for (const rel of ['src/App.tsx', 'src/components/AppShell.tsx', 'src/components/CommandPalette.tsx']) {
      expect(/<div[^>]*onClick/.test(read(rel)), rel).toBe(false);
    }
  });

  it('icon-only buttons always carry an accessible name', () => {
    const src = read('src/components/AppShell.tsx');
    const iconButtons = src.match(/<IconButton\b[^>]*>/g) ?? [];
    expect(iconButtons.length).toBeGreaterThan(0);
    for (const tag of iconButtons) expect(tag.includes('label='), tag).toBe(true);
  });

  it('global CSS provides a focus ring and honours reduced motion', () => {
    const css = read('src/index.css');
    expect(css.includes(':focus-visible')).toBe(true);
    expect(css.includes('prefers-reduced-motion')).toBe(true);
  });

  it('theme comes from tokens, not an !important override layer', () => {
    const css = read('src/index.css');
    expect(css.includes('@theme')).toBe(true);
    expect(css.includes('!important')).toBe(false);
  });

  it('index.html is notch-aware, theme-coloured and paints the saved theme before React', () => {
    const html = read('index.html');
    expect(html.includes('viewport-fit=cover')).toBe(true);
    expect(html.includes('name="theme-color"')).toBe(true);
    expect(html.includes('magar_app_theme')).toBe(true);
    expect(html.includes('rel="icon"')).toBe(true);
  });

  it('modules are code-split so phones download only the screen in view', () => {
    const app = read('src/App.tsx');
    expect((app.match(/lazy\(/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect(app.includes('<Suspense')).toBe(true);
  });

  it('screen changes are routed through the URL hash', () => {
    const app = read('src/App.tsx');
    expect(app.includes('hashchange')).toBe(true);
    expect(app.includes('parseHash(')).toBe(true);
  });
});
