'use client';

import { useState, useEffect, useCallback } from 'react';

const THEME_STORAGE_KEY = 'bakastream-theme-v12';
const LEGACY_STORAGE_KEYS = [
  'bakastream-theme-v11',
  'bakastream-theme-v10',
  'bakastream-theme-v9',
  'bakastream-theme-v8',
];

export type ThemeId = 'dark' | 'obsidian' | 'champagne';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  badge: string;
  accent: string;
  secondaryAccent: string;
  bgPrimary: string;
  description: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    name: 'Crimson Charcoal',
    badge: 'DUAL TONE',
    accent: '#F01820',
    secondaryAccent: '#D3D3D3',
    bgPrimary: '#29252B',
    description: 'Charcoal #29252B · Crimson Red #F01820 · Light Grey #D3D3D3',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Cyan',
    badge: 'DUAL TONE',
    accent: '#00D1FF',
    secondaryAccent: '#CBD5E1',
    bgPrimary: '#0B111A',
    description: 'Deep Obsidian #0B111A · Ice Cyan #00D1FF · Mist Silver',
  },
  {
    id: 'champagne',
    name: 'Onyx & Champagne',
    badge: 'DUAL TONE',
    accent: '#F5A623',
    secondaryAccent: '#E8E2D6',
    bgPrimary: '#16141A',
    description: 'Warm Onyx #16141A · Champagne Gold #F5A623 · Alabaster',
  },
];

const VALID_THEMES = new Set<ThemeId>(['dark', 'obsidian', 'champagne']);

const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  dark: 'dark',
  light: 'dark',
  midnight: 'dark',
  cyberpunk: 'obsidian',
  solo: 'obsidian',
  emerald: 'obsidian',
  obsidian: 'obsidian',
  solar: 'champagne',
  champagne: 'champagne',
};

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeId>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      let storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (!storedTheme) {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          const val = window.localStorage.getItem(legacyKey);
          if (val) {
            storedTheme = val;
            break;
          }
        }
      }

      const initialTheme: ThemeId =
        storedTheme && LEGACY_THEME_MAP[storedTheme] ? LEGACY_THEME_MAP[storedTheme] : 'dark';

      setThemeState(initialTheme);
      document.documentElement.setAttribute('data-theme', initialTheme);
      document.documentElement.removeAttribute('data-mode');
    } catch {
      setThemeState('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const setTheme = useCallback((nextTheme: ThemeId) => {
    if (!VALID_THEMES.has(nextTheme)) return;
    setThemeState(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
      document.documentElement.removeAttribute('data-mode');
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  return {
    theme,
    setTheme,
    mounted,
    themes: THEME_OPTIONS,
  };
}
