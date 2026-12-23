import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { DialectId, UserStats, AvatarItem } from './types';
import { AVATAR_ITEMS } from './data/avatarData';
import { loadJSON, saveJSON, getBrowserStorage } from './utils/safe-storage';
import { AppTopBar, BottomTabBar, SectionTabs, BrandMark } from './components/AppShell';
import { MagarHomeIntro } from './components/MagarHomeIntro';
import { LaliGuransCelebration } from './components/LaliGuransCelebration';
import { ThemeProvider } from './context/ThemeContext';
import { NavTabId } from './types/navbar';
import { parseHash, toHash, isNavTabId } from './utils/hash-route';
import { RecallBook, answerWord, dayNumber, meetWord, parseRecallBook, serializeRecallBook } from './utils/recall';
import { WORKSPACES, WorkspaceId, getSubTab, getWorkspaceForTab } from './utils/ui-makeover';

// Each screen is its own chunk: phones download only what is on screen
const LessonLab = lazy(() => import('./components/LessonLab').then((m) => ({ default: m.LessonLab })));
const SandTracingCanvas = lazy(() =>
  import('./components/SandTracingCanvas').then((m) => ({ default: m.SandTracingCanvas }))
);
const DialectMatrix = lazy(() => import('./components/DialectMatrix').then((m) => ({ default: m.DialectMatrix })));
const CulturalManuscript = lazy(() =>
  import('./components/CulturalManuscript').then((m) => ({ default: m.CulturalManuscript }))
);
const VirtualKeyboard = lazy(() => import('./components/VirtualKeyboard').then((m) => ({ default: m.VirtualKeyboard })));
const AvatarWardrobe = lazy(() => import('./components/AvatarWardrobe').then((m) => ({ default: m.AvatarWardrobe })));
const MagarWordsLearner = lazy(() =>
  import('./components/MagarWordsLearner').then((m) => ({ default: m.MagarWordsLearner }))
);
const DailyConversationLab = lazy(() =>
  import('./components/DailyConversationLab').then((m) => ({ default: m.DailyConversationLab }))
);
const ReferencesAndLinks = lazy(() =>
  import('./components/ReferencesAndLinks').then((m) => ({ default: m.ReferencesAndLinks }))
);
const MagarClansAndDemography = lazy(() =>
  import('./components/MagarClansAndDemography').then((m) => ({ default: m.MagarClansAndDemography }))
);
const VillageScene = lazy(() => import('./components/VillageScene').then((m) => ({ default: m.VillageScene })));
const RootsPath = lazy(() => import('./components/RootsPath').then((m) => ({ default: m.RootsPath })));
const CommandPalette = lazy(() => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })));

const DEFAULT_USER_STATS: UserStats = {
  activeDialect: 'dhut',
  completedLessonIds: [],
  tracedGlyphIds: [],
  openedChapterIds: [],
  completedSceneIds: [],
  dialectChosen: false,
  soundEnabled: true,
};

const readHashTab = (): NavTabId => (typeof window === 'undefined' ? 'home' : parseHash(window.location.hash));

/** Placeholder while a screen chunk downloads: same rhythm as a real screen, no layout jump. */
const ScreenSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-hidden="true">
    <div className="h-8 w-2/3 max-w-sm rounded-xl bg-ink/5" />
    <div className="h-4 w-full max-w-lg rounded-lg bg-ink/5" />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
      <div className="h-36 rounded-2xl bg-ink/5" />
      <div className="h-36 rounded-2xl bg-ink/5" />
    </div>
  </div>
);

function AppContent() {
  // Navigation: the URL hash is the source of truth (deep links, refresh, back button)
  const [currentTab, setCurrentTab] = useState<NavTabId>(readHashTab);
  const [focusWordIndex, setFocusWordIndex] = useState<number | undefined>(undefined);
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  // Last screen visited inside each destination, so the bottom bar returns you where you were
  const lastTabByWorkspace = useRef<Partial<Record<WorkspaceId, NavTabId>>>({});

  // User Stats & Persistence
  // Persisted data is untrusted: loadJSON validates each field against the defaults
  const [userStats, setUserStats] = useState<UserStats>(() =>
    loadJSON(getBrowserStorage(), 'akkha_user_stats', DEFAULT_USER_STATS)
  );

  const [recall, setRecall] = useState<RecallBook>(() =>
    parseRecallBook(loadJSON<Record<string, unknown>>(getBrowserStorage(), 'akkha_recall', {}))
  );
  const [startSceneId, setStartSceneId] = useState<string | undefined>(undefined);

  // Avatar Items Inventory (everything can be worn). Item definitions always come from AVATAR_ITEMS;
  // only each item's saved equip flag is restored, so stale or junk entries are ignored.
  const [avatarItems, setAvatarItems] = useState<AvatarItem[]>(() => {
    const storage = getBrowserStorage();
    const savedEquip = loadJSON<Record<string, unknown>>(storage, 'akkha_avatar_equipped', {});
    if (Object.keys(savedEquip).length === 0) {
      // One-time migration from the legacy full-item array key
      try {
        const legacy: unknown = JSON.parse(storage?.getItem('akkha_avatar_items') ?? 'null');
        if (Array.isArray(legacy)) {
          for (const entry of legacy) {
            if (entry && typeof entry.id === 'string' && typeof entry.isEquipped === 'boolean') {
              savedEquip[entry.id] = entry.isEquipped;
            }
          }
        }
      } catch {
        // ignore malformed legacy data
      }
    }
    return AVATAR_ITEMS.map((item) => ({
      ...item,
      isEquipped: typeof savedEquip[item.id] === 'boolean' ? (savedEquip[item.id] as boolean) : item.isEquipped,
    }));
  });

  // Modal Dialogs
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // Hash → state
  useEffect(() => {
    const onHashChange = () => setCurrentTab(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // On every screen change: remember it, reset scroll, move focus to the new screen, update the title
  useEffect(() => {
    lastTabByWorkspace.current[getWorkspaceForTab(currentTab)] = currentTab;
    const label = getSubTab(currentTab).label;
    document.title = currentTab === 'home' ? 'Akkha Magar · Learn Magar language & Akkha Lipi' : `${label} · Akkha Magar`;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [currentTab]);

  const navigate = useCallback((tab: NavTabId) => {
    if (tab !== 'words') setFocusWordIndex(undefined);
    if (tab !== 'scenes') setStartSceneId(undefined);
    const next = toHash(tab);
    if (window.location.hash === next || (tab === 'home' && window.location.hash === '')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = next;
  }, []);

  const selectWorkspace = useCallback(
    (id: WorkspaceId) => {
      const ws = WORKSPACES.find((w) => w.id === id);
      if (!ws) return;
      navigate(lastTabByWorkspace.current[id] ?? ws.defaultTab);
    },
    [navigate]
  );

  const navigateFromSearch = useCallback(
    (tab: NavTabId, wordIndex?: number) => {
      navigate(tab);
      if (wordIndex !== undefined) setFocusWordIndex(wordIndex);
    },
    [navigate]
  );

  // ⌘K / Ctrl K / "/" opens search (but "/" never hijacks typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen((v) => !v);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Sync to LocalStorage
  useEffect(() => {
    saveJSON(getBrowserStorage(), 'akkha_user_stats', userStats);
  }, [userStats]);

  useEffect(() => {
    saveJSON(getBrowserStorage(), 'akkha_recall', serializeRecallBook(recall));
  }, [recall]);

  useEffect(() => {
    const equipped: Record<string, boolean> = {};
    for (let i = 0; i < avatarItems.length; i++) {
      equipped[avatarItems[i].id] = Boolean(avatarItems[i].isEquipped);
    }
    saveJSON(getBrowserStorage(), 'akkha_avatar_equipped', equipped);
  }, [avatarItems]);

  // Handlers
  const handleDialectSelect = (dialect: DialectId) => {
    setUserStats((prev) => ({ ...prev, activeDialect: dialect, dialectChosen: true }));
  };

  const handleMeetWord = useCallback((key: string) => {
    setRecall((prev) => meetWord(prev, key, dayNumber(new Date())));
  }, []);

  const handleAnswerWord = useCallback((key: string, correct: boolean) => {
    const today = dayNumber(new Date());
    setRecall((prev) => answerWord(meetWord(prev, key, today), key, correct, today));
  }, []);

  const handleOpenScene = (sceneId: string) => {
    navigate('scenes');
    setStartSceneId(sceneId);
  };

  const handleCompleteLesson = (lessonId: string) => {
    setUserStats((prev) =>
      prev.completedLessonIds.includes(lessonId)
        ? prev
        : { ...prev, completedLessonIds: [...prev.completedLessonIds, lessonId] }
    );
    setShowCelebration(true);
  };

  const handleTraceComplete = (glyphId: string) => {
    setUserStats((prev) =>
      prev.tracedGlyphIds.includes(glyphId)
        ? prev
        : { ...prev, tracedGlyphIds: [...prev.tracedGlyphIds, glyphId] }
    );
    setShowCelebration(true);
  };

  const handleReadChapter = (chapterId: string) => {
    setUserStats((prev) =>
      prev.openedChapterIds.includes(chapterId)
        ? prev
        : { ...prev, openedChapterIds: [...prev.openedChapterIds, chapterId] }
    );
  };

  const handleCompleteScene = (sceneId: string) => {
    setUserStats((prev) =>
      prev.completedSceneIds.includes(sceneId)
        ? prev
        : { ...prev, completedSceneIds: [...prev.completedSceneIds, sceneId] }
    );
    setShowCelebration(true);
  };

  const handleToggleEquipAvatarItem = (item: AvatarItem) => {
    setAvatarItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, isEquipped: !i.isEquipped } : i
      )
    );
  };

  const shellNav = {
    currentTab,
    onSelectTab: navigate,
    onSelectWorkspace: selectWorkspace,
    onOpenSearch: () => setIsSearchOpen(true),
  };

  return (
    <div className="min-h-dvh bg-surface-0 text-ink font-sans">
      <a
        href="#main-content"
        onClick={(e) => {
          // The hash is the router; focus the landmark directly instead of navigating
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-3 focus:rounded-xl focus:bg-ink focus:text-surface-0 focus:font-semibold"
      >
        Skip to content
      </a>

      <div className="flex flex-col min-h-dvh">
        <AppTopBar
          {...shellNav}
          userStats={userStats}
          onSelectDialect={handleDialectSelect}
        />

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          aria-label={getSubTab(currentTab).label}
          className={`flex-1 w-full pb-[calc(7rem+env(safe-area-inset-bottom))] focus:outline-none ${
            currentTab === 'home' ? '' : 'max-w-2xl mx-auto @container px-4 sm:px-6 pt-4 sm:pt-8'
          }`}
        >
          <SectionTabs currentTab={currentTab} onSelectTab={navigate} />

          <Suspense fallback={<ScreenSkeleton />}>
            <div key={currentTab} className="motion-safe:animate-enter">
              {currentTab === 'home' && (
                <MagarHomeIntro
                  onSelectTab={navigate}
                  userStats={userStats}
                  onSelectDialect={handleDialectSelect}
                  recall={recall}
                  onMeetWord={handleMeetWord}
                  onAnswerWord={handleAnswerWord}
                  onOpenScene={handleOpenScene}
                />
              )}

              {currentTab === 'path' && (
                <RootsPath userStats={userStats} onSelectTab={navigate} onReadChapter={handleReadChapter} />
              )}

              {currentTab === 'scenes' && (
                <VillageScene
                  activeDialect={userStats.activeDialect}
                  completedSceneIds={userStats.completedSceneIds}
                  startSceneId={startSceneId}
                  onComplete={handleCompleteScene}
                  onMeetWord={handleMeetWord}
                  onAnswerWord={handleAnswerWord}
                  onNavigate={navigate}
                />
              )}

              {currentTab === 'lab' && (
                <LessonLab
                  userStats={userStats}
                  onCompleteLesson={handleCompleteLesson}
                />
              )}

              {currentTab === 'words' && (
                <MagarWordsLearner focusWordIndex={focusWordIndex} onKeepWord={handleMeetWord} />
              )}

              {currentTab === 'sand' && (
                <SandTracingCanvas onTraceComplete={handleTraceComplete} />
              )}

              {currentTab === 'dialects' && (
                <DialectMatrix
                  activeDialect={userStats.activeDialect}
                  onSelectDialect={handleDialectSelect}
                />
              )}

              {currentTab === 'library' && <CulturalManuscript />}

              {currentTab === 'keyboard' && <VirtualKeyboard />}

              {currentTab === 'wardrobe' && (
                <AvatarWardrobe avatarItems={avatarItems} onToggleEquip={handleToggleEquipAvatarItem} />
              )}

              {currentTab === 'clans' && <MagarClansAndDemography />}

              {currentTab === 'conversations' && (
                <DailyConversationLab
                  activeDialect={userStats.activeDialect}
                  onSelectDialect={handleDialectSelect}
                />
              )}

              {currentTab === 'references' && <ReferencesAndLinks onSelectTab={navigate} />}
            </div>
          </Suspense>
        </main>

        {/* Desktop footer; clears the floating dock */}
        <footer className="hidden md:block border-t border-line pb-28">
          <div className="max-w-2xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted">
            <div className="flex items-center gap-3">
              <BrandMark />
              <div>
                <div className="font-heading font-bold text-sm text-ink">
                  Akkha Magar <span className="word-deva font-normal">अक्खा मगर</span>
                </div>
                <div>Akkha Lipi and the Dhut, Kham and Kaike dialects</div>
              </div>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-1">
              {(['clans', 'library', 'references'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => navigate(tab)}
                  className="min-h-11 px-3 rounded-lg hover:text-ink hover:bg-ink/5 transition-colors"
                >
                  {getSubTab(tab).label}
                </button>
              ))}
            </nav>
          </div>
        </footer>
      </div>

      <BottomTabBar {...shellNav} />

      {/* Screen-reader announcement of screen changes */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {getSubTab(currentTab).label}
      </div>

      {/* Modals & Visual FX Overlays */}
      <Suspense fallback={null}>
        {isSearchOpen && (
          <CommandPalette open={isSearchOpen} onClose={() => setIsSearchOpen(false)} onNavigate={navigateFromSearch} />
        )}
      </Suspense>

      <LaliGuransCelebration
        active={showCelebration}
        onComplete={() => setShowCelebration(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
