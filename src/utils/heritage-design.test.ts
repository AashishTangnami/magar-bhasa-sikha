import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('Modern Heritage design system (design-system/akkha-magar/MASTER.md)', () => {
  it('defines the earthy heritage tokens in both themes', () => {
    const css = read('src/index.css');
    for (const token of ['--parchment', '--indigo', '--jade', '--ochre']) {
      expect(css.includes(`${token}:`), token).toBe(true);
    }
    expect(css.includes('#FDFAF3'), 'handmade paper page').toBe(true);
    expect(css.includes('#A0442A'), 'terracotta accent').toBe(true);
    expect(css.includes('#1C1612'), 'lamplight dark page').toBe(true);
  });

  it('headings and stories are set in the Newsreader serif; UI stays Lexend', () => {
    const css = read('src/index.css');
    expect(/h1, h2, h3, \.font-heading \{\s*font-family: 'Newsreader'/.test(css)).toBe(true);
    expect(css.includes('Noto Serif Devanagari')).toBe(true);
    expect(css.includes("--font-sans: 'Lexend'")).toBe(true);
    const html = read('index.html');
    expect(html.includes('family=Newsreader')).toBe(true);
    expect(html.includes('family=Noto+Serif+Devanagari')).toBe(true);
  });

  it('paper grain is a fixed, non-interactive decorative layer', () => {
    const css = read('src/index.css');
    expect(css.includes('feTurbulence')).toBe(true);
    expect(/body::before \{[^}]*pointer-events: none/.test(css)).toBe(true);
  });

  it('reveal motion is scroll-driven CSS, feature-guarded and reduced-motion safe', () => {
    const css = read('src/index.css');
    expect(css.includes('animation-timeline: view()')).toBe(true);
    expect(css.includes('@supports (animation-timeline: view())')).toBe(true);
    const reveal = css.slice(css.indexOf('@supports (animation-timeline: view())'));
    expect(reveal.includes('prefers-reduced-motion: no-preference')).toBe(true);
  });

  it('opens on handmade paper unless the learner saved lamplight', () => {
    const html = read('index.html');
    expect(html.includes("var theme = 'bright'")).toBe(true);
    expect(read('src/context/ThemeContext.tsx').includes("return 'bright';\n};")).toBe(true);
  });
});

describe('The Linear Tapestry shell', () => {
  it('has no left sidebar: the thumb dock serves every width', () => {
    const shell = read('src/components/AppShell.tsx');
    const app = read('src/App.tsx');
    expect(shell.includes('SideRail')).toBe(false);
    expect(app.includes('SideRail')).toBe(false);
    expect(app.includes('md:pl-20')).toBe(false);
  });

  it('content flows in one centred reading column that modules can query', () => {
    const app = read('src/App.tsx');
    // Home is a full-width stage; every other screen keeps the reading column
    expect(/<main[\s\S]*?max-w-2xl[^']*@container/.test(app)).toBe(true);
  });
});

describe('Courtyard home and the Roots Path', () => {
  it('home is a place, not a grid of modules, and asks for the family language in place', () => {
    const home = read('src/components/MagarHomeIntro.tsx');
    expect(home.includes('<Courtyard')).toBe(true);
    expect(home.includes('LEARNING_MODULES')).toBe(false);
    const courtyard = read('src/components/Courtyard.tsx');
    expect(courtyard.includes('Which Magar does your family speak?')).toBe(true);
    expect(courtyard.includes('Show meaning')).toBe(true);
    expect(courtyard.includes('aria-live')).toBe(true);
  });

  it('the Roots Path keeps its chapter trail, on its own screen', () => {
    const path = read('src/components/RootsPath.tsx');
    expect(path.includes('computeChapterStates(')).toBe(true);
    expect(path.includes('JOURNEY_CHAPTERS')).toBe(true);
    expect(path.includes('aria-label="Roots Path"')).toBe(true);
  });

  it('chapter stories put hear and practice actions in a bottom action bar', () => {
    expect(existsSync(resolve(process.cwd(), 'src/components/ChapterStory.tsx'))).toBe(true);
    const story = read('src/components/ChapterStory.tsx');
    expect(story.includes('PronounceButton')).toBe(true);
    expect(story.includes('sticky bottom-0')).toBe(true);
    expect(story.includes('createPortal(')).toBe(true);
  });

  it('learners can hear words: a labelled pronunciation button backed by Web Speech', () => {
    const btn = read('src/components/PronounceButton.tsx');
    expect(btn.includes('aria-label')).toBe(true);
    expect(btn.includes('speak(')).toBe(true);
  });
});

describe('Ink-brush tracing canvas', () => {
  it('uses Pointer Events, device-pixel-ratio backing and the ink width model', () => {
    const src = read('src/components/SandTracingCanvas.tsx');
    expect(src.includes('onPointerDown')).toBe(true);
    expect(src.includes('setPointerCapture')).toBe(true);
    expect(src.includes('devicePixelRatio')).toBe(true);
    expect(src.includes('inkWidth(')).toBe(true);
    expect(src.includes('onTouchStart')).toBe(false);
    expect(src.includes('onMouseDown')).toBe(false);
    expect(src.includes('scoreTrace(')).toBe(true);
    expect(src.includes('pushStrokePoint(')).toBe(true);
  });
});

describe('Scene-based learning (Scene 1: Morning in the village)', () => {
  it('voice is deferred: the pronunciation switch is off', () => {
    expect(read('src/utils/pronounce.ts').includes('export const VOICE_ENABLED = false')).toBe(true);
    expect(read('src/components/PronounceButton.tsx').includes('VOICE_ENABLED')).toBe(true);
  });

  it('Learn opens on Scenes, ahead of the word library', () => {
    const ws = read('src/utils/ui-makeover.ts');
    expect(/tabs: \['scenes',/.test(ws)).toBe(true);
    expect(read('src/App.tsx').includes("import('./components/VillageScene')")).toBe(true);
  });

  it('Home invites the learner into today\'s scene', () => {
    expect(read('src/components/MagarHomeIntro.tsx').includes('Today’s scene')).toBe(true);
  });

  it('the scene illustration is labelled for assistive tech and the Dhaka ornament exists', () => {
    const art = read('src/components/SceneArt.tsx');
    expect(art.includes('role="img"')).toBe(true);
    expect((art.match(/<title/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect((art.match(/role="img"/g) ?? []).length).toBeGreaterThanOrEqual(1);
    expect(read('src/index.css').includes('@utility dhaka')).toBe(true);
  });
});
