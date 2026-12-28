import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Crown,
  Edit3,
  Home,
  Keyboard,
  Languages,
  MessageSquare,
  Moon,
  Route,
  Sunrise,
  ScrollText,
  Search,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { DialectId, UserStats } from '../types';
import { DIALECTS } from '../data/dialectData';
import { NavTabId } from '../types/navbar';
import { useTheme } from '../context/ThemeContext';
import { WORKSPACES, WorkspaceId, getSubTab, getWorkspaceForTab, sectionTabs } from '../utils/ui-makeover';
import { bindDismiss } from '../utils/dismiss';

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

export const NavIcon: React.FC<{ name: string; className?: string }> = ({ name, className = 'w-5 h-5' }) => {
  switch (name) {
    case 'Home':
      return <Home className={className} aria-hidden="true" />;
    case 'Route':
      return <Route className={className} aria-hidden="true" />;
    case 'Sunrise':
      return <Sunrise className={className} aria-hidden="true" />;
    case 'Languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'Edit3':
      return <Edit3 className={className} aria-hidden="true" />;
    case 'Compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'ScrollText':
      return <ScrollText className={className} aria-hidden="true" />;
    case 'Users':
      return <Users className={className} aria-hidden="true" />;
    case 'Keyboard':
      return <Keyboard className={className} aria-hidden="true" />;
    case 'Crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'Bookmark':
      return <Bookmark className={className} aria-hidden="true" />;
    case 'BookOpen':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'MessageSquare':
      return <MessageSquare className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
};

interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string;
}

/** Square 44px icon-only button; `label` becomes its accessible name and tooltip. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, className = '', children, ...rest }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-ink/5 active:bg-ink/10 transition-colors ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
);
IconButton.displayName = 'IconButton';

/** Brand mark: the Akkha vowel A in a warm tile. */
export const BrandMark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => (
  <span
    aria-hidden="true"
    className={`inline-flex items-center justify-center rounded-xl font-akkha font-bold bg-accent-strong text-amber-100 dark:bg-accent dark:text-on-accent ${
      size === 'sm' ? 'w-9 h-9 text-xl' : 'w-12 h-12 text-3xl'
    }`}
  >
    𑀅
  </span>
);

/**
 * Bottom sheet on phones, centred card on larger screens. Rendered in a portal so a
 * blurred sticky header can never become its containing block.
 */
export const Sheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px] animate-fade cursor-default"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full sm:max-w-sm max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-surface-2 text-ink border border-line shadow-float animate-sheet sm:animate-pop pb-[env(safe-area-inset-bottom)] focus:outline-none"
      >
        <div className="sm:hidden flex justify-center pt-2.5" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <div className="px-5 pt-3 sm:pt-5 pb-2 text-base font-heading font-bold">{title}</div>
        <div className="px-3 pb-4">{children}</div>
      </div>
    </div>,
    document.body
  );
};

/** 'Dhut (ढुट)' → 'Dhut' */
export const shortDialectName = (name: string): string => name.split(' (')[0];

/* ------------------------------------------------------------------ */
/* Dialect picker                                                      */
/* ------------------------------------------------------------------ */

const DialectOptions: React.FC<{
  active: DialectId;
  onSelect: (id: DialectId) => void;
}> = ({ active, onSelect }) => (
  <div role="radiogroup" aria-label="Magar dialect" className="space-y-1">
    {Object.values(DIALECTS).map((d) => {
      const selected = d.id === active;
      return (
        <button
          key={d.id}
          type="button"
          role="radio"
          aria-checked={selected}
          onClick={() => onSelect(d.id)}
          className={`w-full min-h-14 flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${
            selected ? 'bg-accent-soft' : 'hover:bg-ink/5'
          }`}
        >
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-ink">
              {shortDialectName(d.name)} <span className="word-deva font-normal">{d.nativeName}</span>
            </span>
            <span className="block text-xs text-ink-muted truncate">{d.region}</span>
          </span>
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
              selected ? 'bg-accent border-accent text-on-accent' : 'border-line-strong'
            }`}
          >
            {selected && <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />}
          </span>
        </button>
      );
    })}
  </div>
);

/** Compact dialect chip: opens a bottom sheet on phones and a popover from md up. */
const DialectSwitcher: React.FC<{
  active: DialectId;
  onSelect: (id: DialectId) => void;
}> = ({ active, onSelect }) => {
  const [open, setOpen] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dialect = DIALECTS[active] || DIALECTS.dhut;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open || !isWide) return;
    return bindDismiss(window, (node) => {
      if (node instanceof Node && wrapRef.current?.contains(node)) return;
      setOpen(false);
    });
  }, [open, isWide]);

  const choose = (id: DialectId) => {
    onSelect(id);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Dialect: ${dialect.name}. Change dialect`}
        className="min-h-11 inline-flex items-center gap-1.5 whitespace-nowrap pl-3 pr-2 rounded-full border border-line bg-surface-1 text-xs font-semibold text-ink hover:border-line-strong transition-colors"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
        <span>{shortDialectName(dialect.name)}</span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-subtle" aria-hidden="true" />
      </button>

      {isWide && open && (
        <div className="absolute right-0 mt-2 w-80 p-2 rounded-2xl bg-surface-2 border border-line shadow-float animate-pop z-50">
          <div className="px-3 pt-1.5 pb-2 text-xs font-semibold text-ink-muted">Learning dialect</div>
          <DialectOptions active={active} onSelect={choose} />
        </div>
      )}

      {!isWide && (
        <Sheet open={open} onClose={() => setOpen(false)} title="Learning dialect">
          <DialectOptions active={active} onSelect={choose} />
        </Sheet>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Top bar                                                             */
/* ------------------------------------------------------------------ */

export interface AppShellNavProps {
  currentTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onSelectWorkspace: (id: WorkspaceId) => void;
  onOpenSearch: () => void;
}

export const AppTopBar: React.FC<
  AppShellNavProps & {
    userStats: UserStats;
    onSelectDialect: (id: DialectId) => void;
  }
> = ({ currentTab, onSelectTab, onOpenSearch, userStats, onSelectDialect }) => {
  const { isBright, toggleTheme } = useTheme();
  const sub = getSubTab(currentTab);
  const isHome = currentTab === 'home';

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-surface-0 pt-[env(safe-area-inset-top)]">
      <div className="h-14 md:h-16 max-w-3xl mx-auto flex items-center gap-2 px-2 sm:px-4">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-label="Akkha Magar home"
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl shrink-0"
        >
          <BrandMark />
        </button>

        <div className="min-w-0 flex-1">
          <div className="md:hidden truncate font-heading font-semibold text-lg text-ink max-[359px]:text-base">
            {isHome ? 'Akkha Magar' : sub.label}
          </div>

          {/* Search field (md+) */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden md:flex w-full max-w-md min-h-11 items-center gap-2.5 px-3.5 rounded-xl border border-line bg-surface-1 text-sm text-ink-subtle hover:border-line-strong transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span className="flex-1 text-left">Search words and sections</span>
            <kbd className="text-xs font-sans text-ink-subtle border border-line rounded-md px-1.5 py-0.5">⌘K</kbd>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <DialectSwitcher active={userStats.activeDialect} onSelect={onSelectDialect} />

          <IconButton label={isBright ? 'Switch to dark theme' : 'Switch to bright theme'} onClick={toggleTheme}>
            {isBright ? <Moon className="w-5 h-5" aria-hidden="true" /> : <Sun className="w-5 h-5" aria-hidden="true" />}
          </IconButton>
        </div>
      </div>
    </header>
  );
};

/* ------------------------------------------------------------------ */
/* Thumb dock: one floating bar for every width (no sidebar)          */
/* ------------------------------------------------------------------ */

export const BottomTabBar: React.FC<AppShellNavProps> = ({ currentTab, onSelectWorkspace, onOpenSearch }) => {
  const activeWs = getWorkspaceForTab(currentTab);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pointer-events-none"
    >
      <ul className="pointer-events-auto grid grid-cols-5 max-w-md mx-auto rounded-[1.75rem] border border-line bg-surface-2 shadow-float px-1">
        {WORKSPACES.map((ws) => {
          const active = ws.id === activeWs;
          return (
            <li key={ws.id}>
              <button
                type="button"
                onClick={() => onSelectWorkspace(ws.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-16 flex flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors ${
                  active ? 'text-ink' : 'text-ink-subtle hover:text-ink-muted'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center h-8 w-14 rounded-full transition-colors ${
                    active ? 'bg-accent-soft text-accent' : ''
                  }`}
                >
                  <NavIcon name={ws.iconName} className={`w-5 h-5 ${active ? 'stroke-[2.25]' : ''}`} />
                </span>
                <span>{ws.label}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full min-h-16 flex flex-col items-center justify-center gap-1 text-[12px] font-medium text-ink-subtle hover:text-ink-muted transition-colors"
          >
            <span className="inline-flex items-center justify-center h-8 w-14 rounded-full">
              <Search className="w-5 h-5" aria-hidden="true" />
            </span>
            <span>Search</span>
          </button>
        </li>
      </ul>
    </nav>
  );
};

/* ------------------------------------------------------------------ */
/* Section tabs (segmented sub-navigation inside a destination)        */
/* ------------------------------------------------------------------ */

export const SectionTabs: React.FC<{ currentTab: NavTabId; onSelectTab: (tab: NavTabId) => void }> = ({
  currentTab,
  onSelectTab,
}) => {
  const ws = WORKSPACES.find((w) => w.id === getWorkspaceForTab(currentTab));
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [currentTab]);

  const tabs = ws ? sectionTabs(ws) : [];
  if (!ws || tabs.length < 2) return null;

  return (
    <nav aria-label={`${ws.label} sections`} className="-mx-4 sm:-mx-6 mb-6">
      <ul className="flex gap-2 overflow-x-auto snap-x snap-mandatory scroll-px-4 sm:scroll-px-6 scrollbar-none fade-x px-4 sm:px-6 py-1">
        {tabs.map((sub) => {
          const active = sub.id === currentTab;
          return (
            <li key={sub.id} className="snap-start shrink-0">
              <button
                ref={active ? activeRef : undefined}
                type="button"
                onClick={() => onSelectTab(sub.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-11 inline-flex items-center gap-2 px-4 rounded-full text-sm font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-ink text-surface-0 border-ink'
                    : 'bg-surface-1 text-ink-muted border-line hover:text-ink hover:border-line-strong'
                }`}
              >
                <NavIcon name={sub.iconName} className="w-4 h-4" />
                {sub.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
