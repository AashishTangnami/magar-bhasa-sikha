import React, { createContext, useContext, useState, useEffect } from 'react';

export type Theme = 'dark' | 'bright';

interface ThemeContextType {
  theme: Theme;
  isBright: boolean;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Browser chrome colour (status bar / address bar) per theme: handmade paper and lamplight
const THEME_COLOR: Record<Theme, string> = { bright: '#FDFAF3', dark: '#1C1612' };

const readInitialTheme = (): Theme => {
  // index.html already painted the saved or system theme onto <html>; adopt it
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (root.classList.contains('light')) return 'bright';
    if (root.classList.contains('dark')) return 'dark';
  }
  try {
    const saved = localStorage.getItem('magar_app_theme');
    if (saved === 'bright' || saved === 'dark') return saved;
  } catch {
    // storage unavailable
  }
  return 'bright';
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    try {
      localStorage.setItem('magar_app_theme', theme);
    } catch {
      // safe fallback
    }

    const root = document.documentElement;
    const bright = theme === 'bright';
    root.classList.toggle('light', bright);
    root.classList.toggle('theme-bright', bright);
    root.classList.toggle('dark', !bright);
    root.classList.toggle('theme-dark', !bright);

    const metas = document.querySelectorAll('meta[name="theme-color"]');
    for (let i = 0; i < metas.length; i++) metas[i].setAttribute('content', THEME_COLOR[theme]);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'bright' : 'dark'));
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isBright: theme === 'bright',
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
