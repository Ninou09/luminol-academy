'use client';

import type { Locale } from '@luminol/localization';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { portalThemeCookie, type PortalTheme } from '../lib/portal-theme';

const themeContext = createContext<{
  theme: PortalTheme;
  setTheme: (theme: PortalTheme) => void;
} | null>(null);

export function PortalThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme: PortalTheme;
  children: ReactNode;
}) {
  const [theme, updateTheme] = useState(initialTheme);
  function setTheme(next: PortalTheme) {
    updateTheme(next);
    document.documentElement.dataset.portalTheme = next;
    document.cookie = portalThemeCookie(next, location.protocol === 'https:');
  }
  return (
    <themeContext.Provider value={{ theme, setTheme }}>
      {children}
    </themeContext.Provider>
  );
}

export function usePortalTheme() {
  const context = useContext(themeContext);
  if (!context) throw new Error('PortalThemeProvider is required');
  return context;
}

const labels = {
  en: {
    light: 'Light appearance',
    dark: 'Dark appearance',
    label: 'Appearance',
  },
  fr: {
    light: 'Apparence claire',
    dark: 'Apparence sombre',
    label: 'Apparence',
  },
  ar: { light: 'المظهر الفاتح', dark: 'المظهر الداكن', label: 'المظهر' },
} as const;

export function PortalThemeToggle({
  locale,
  compact = false,
}: {
  locale: Locale;
  compact?: boolean;
}) {
  const { theme, setTheme } = usePortalTheme();
  const copy = labels[locale];
  if (compact)
    return (
      <button
        className="portal-theme-icon"
        type="button"
        title={copy[theme === 'dark' ? 'light' : 'dark']}
        aria-label={copy.dark}
        aria-pressed={theme === 'dark'}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {theme === 'dark' ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5" />
            </>
          ) : (
            <path d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z" />
          )}
        </svg>
      </button>
    );
  return (
    <fieldset className="portal-theme-options">
      <legend>{copy.label}</legend>
      {(['light', 'dark'] as const).map((value) => (
        <label key={value} data-selected={theme === value}>
          <input
            type="radio"
            name="portal-theme"
            checked={theme === value}
            onChange={() => setTheme(value)}
          />
          {copy[value]}
        </label>
      ))}
    </fieldset>
  );
}
