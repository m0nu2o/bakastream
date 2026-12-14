'use client';

import { useState, useEffect, useCallback } from 'react';

const THEME_STORAGE_KEY = 'bakastream-theme-v11';
const MODE_STORAGE_KEY = 'bakastream-mode-v11';
const LEGACY_STORAGE_KEY_V10 = 'bakastream-theme-v10';
const LEGACY_STORAGE_KEY_V9 = 'bakastream-theme-v9';
const LEGACY_STORAGE_KEY_V8 = 'bakastream-theme-v8';

export type ThemeId = 'dark' | 'obsidian' | 'champagne';

export type ThemeMode = 'dark' | 'light';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  badge: string;
  accent: string;
  accentLight: string;
  secondaryAccent: string;
  bgDark: string;
  bgLight: string;
  description: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    name: 'Crimson Charcoal',
    badge: 'DUAL TONE',
    accent: '#F01820',
    accentLight: '#D9141C',
    secondaryAccent: '#D3D3D3',
    bgDark: '#29252B',
    bgLight: '#D3D3D3',
    description: 'Charcoal #29252B, Crimson Red #F01820 & Light Grey #D3D3D3',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Cyan',
    badge: 'DUAL TONE',
    accent: '#00D1FF',
    accentLight: '#0284C7',
    secondaryAccent: '#CBD5E1',
    bgDark: '#10141C',
    bgLight: '#CBD5E1',
    description: 'Deep Obsidian #10141C, Ice Cyan #00D1FF & Mist Silver',
  },
  {
    id: 'champagne',
    name: 'Onyx & Champagne',
    badge: 'DUAL TONE',
    accent: '#F5A623',
    accentLight: '#D97706',
    secondaryAccent: '#E4E0D8',
    bgDark: '#1B191C',
    bgLight: '#E4E0D8',
    description: 'Matte Onyx #1B191C, Champagne Gold #F5A623 & Ivory Stone',
  },
];

const VALID_THEMES = new Set<ThemeId>(['dark', 'obsidian', 'champagne']);

const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  dark: 'dark',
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
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const storedTheme = (
        window.localStorage.getItem(THEME_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V10) ||
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V9) ||
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V8)
      ) as string | null;

      const storedMode = window.localStorage.getItem(MODE_STORAGE_KEY) as ThemeMode | null;

      let initialTheme: ThemeId = 'dark';
      let initialMode: ThemeMode = storedMode === 'light' ? 'light' : 'dark';

      if (storedTheme === 'light') {
        initialTheme = 'dark';
        initialMode = 'light';
      } else if (storedTheme && LEGACY_THEME_MAP[storedTheme]) {
        initialTheme = LEGACY_THEME_MAP[storedTheme];
      }

      setThemeState(initialTheme);
      setModeState(initialMode);
      document.documentElement.setAttribute('data-theme', initialTheme);
      document.documentElement.setAttribute('data-mode', initialMode);
    } catch {
      setThemeState('dark');
      setModeState('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.setAttribute('data-mode', 'dark');
    }
  }, []);

  const setTheme = useCallback((nextTheme: ThemeId) => {
    if (!VALID_THEMES.has(nextTheme)) return;
    setThemeState(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
      document.documentElement.setAttribute('data-mode', nextMode);
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const toggle = useCallback(() => {
    setModeState(prev => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(MODE_STORAGE_KEY, next);
        document.documentElement.setAttribute('data-mode', next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  return {
    theme,
    mode,
    setTheme,
    setMode,
    toggle,
    mounted,
    themes: THEME_OPTIONS,
    isDark: mode === 'dark',
  };
}
