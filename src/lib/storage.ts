/**
 * Client-side persistence for watchlist, continue-watching and watch history.
 * localStorage-backed (no auth/database required); every helper degrades
 * gracefully when storage is unavailable (private mode, quota).
 *
 * Exposed as a tiny external store so React components can read it with
 * useSyncExternalStore — no setState-in-effect, and every consumer updates
 * together when the list changes.
 */

import type { MediaSummary, MediaType, WatchlistStatus, WatchlistItem } from '@/types';

const WATCHLIST_KEY = 'bakastream:watchlist';
const HISTORY_KEY = 'bakastream:history';
const PROGRESS_KEY_PREFIX = 'bakastream:progress';
const PREF_LANG_KEY = 'bakastream:pref_lang';
const PREF_AUTOSWITCH_KEY = 'bakastream:pref_autoswitch';

/* ── External store plumbing ───────────────────────────────────────────── */

type Listener = () => void;
const listeners = new Set<Listener>();

const notify = () => listeners.forEach(l => l());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', notify);
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Cached parse so getSnapshot returns stable references between mutations. */
const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

function readSnapshot<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
    if (!raw && key.startsWith('bakastream:')) {
      const legacyKey = key.replace('bakastream:', 'skystream:');
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        raw = legacyRaw;
        window.localStorage.setItem(key, legacyRaw);
      }
    }
  } catch {
    return fallback;
  }
  const cached = snapshotCache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;
  let value: T;
  try {
    value = raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    value = fallback;
  }
  snapshotCache.set(key, { raw, value });
  return value;
}

/** Stable empty references for useSyncExternalStore server snapshots. */
export const EMPTY_WATCHLIST: WatchlistItem[] = [];
export const EMPTY_HISTORY: HistoryEntry[] = [];

/* ── Watchlist & Shelf Categorization ──────────────────────────────────── */

let cachedNormalizedWatchlist: WatchlistItem[] = EMPTY_WATCHLIST;
let cachedRawWatchlist: unknown = null;

let cachedCounts: Record<WatchlistStatus | 'all', number> | null = null;
let cachedCountsSource: unknown = null;

export function getWatchlist(statusFilter?: WatchlistStatus): WatchlistItem[] {
  const rawList = readSnapshot<WatchlistItem[]>(WATCHLIST_KEY, EMPTY_WATCHLIST);
  if (rawList !== cachedRawWatchlist) {
    cachedRawWatchlist = rawList;
    cachedNormalizedWatchlist = rawList.map(item => ({
      ...item,
      status: item.status || 'plan_to_watch',
    }));
  }
  if (!statusFilter) return cachedNormalizedWatchlist;
  return cachedNormalizedWatchlist.filter(item => item.status === statusFilter);
}

export function isInWatchlist(type: MediaType, id: number): boolean {
  return getWatchlist().some(item => item.type === type && item.id === id);
}

export function getMediaStatus(type: MediaType, id: number): WatchlistStatus | null {
  const found = getWatchlist().find(item => item.type === type && item.id === id);
  return found ? (found.status || 'plan_to_watch') : null;
}

/**
 * Assigns a media title to a specific shelf/category ('watching', 'plan_to_watch',
 * 'completed', 'on_hold', 'dropped'). Passing null removes the title from all shelves.
 */
export function setMediaStatus(item: MediaSummary, status: WatchlistStatus | null): void {
  const list = getWatchlist();
  const index = list.findIndex(i => i.type === item.type && i.id === item.id);

  if (status === null) {
    if (index >= 0) {
      list.splice(index, 1);
      writeRaw(WATCHLIST_KEY, list);
    }
    return;
  }

  const updatedItem: WatchlistItem = {
    ...(index >= 0 ? list[index] : item),
    ...item,
    status,
    addedAt: index >= 0 && list[index].addedAt ? list[index].addedAt : Date.now(),
  };

  if (index >= 0) {
    list[index] = updatedItem;
  } else {
    list.unshift(updatedItem);
  }

  writeRaw(WATCHLIST_KEY, list.slice(0, 300));
}

/** Adds/removes the title; returns true when it is now in the watchlist. */
export function toggleWatchlist(item: MediaSummary): boolean {
  const currentStatus = getMediaStatus(item.type, item.id);
  if (currentStatus) {
    setMediaStatus(item, null);
    return false;
  } else {
    setMediaStatus(item, 'plan_to_watch');
    return true;
  }
}

export function getWatchlistCounts(): Record<WatchlistStatus | 'all', number> {
  const list = getWatchlist();
  if (list === cachedCountsSource && cachedCounts) {
    return cachedCounts;
  }
  const counts: Record<WatchlistStatus | 'all', number> = {
    all: list.length,
    watching: 0,
    plan_to_watch: 0,
    completed: 0,
    on_hold: 0,
    dropped: 0,
  };
  for (const item of list) {
    const s = item.status || 'plan_to_watch';
    if (counts[s] !== undefined) {
      counts[s]++;
    }
  }
  cachedCountsSource = list;
  cachedCounts = counts;
  return counts;
}

/* ── Continue watching / history ───────────────────────────────────────── */

export interface HistoryEntry extends MediaSummary {
  /** Last time this title was opened (epoch ms). */
  watchedAt: number;
  /** Seconds into the current playthrough. */
  progressSeconds: number;
  durationSeconds: number | null;
  season: number | null;
  episode: number | null;
}

export function getHistory(): HistoryEntry[] {
  return readSnapshot<HistoryEntry[]>(HISTORY_KEY, EMPTY_HISTORY);
}

export function recordWatch(entry: HistoryEntry): void {
  const list = getHistory().filter(h => !(h.type === entry.type && h.id === entry.id));
  writeRaw(HISTORY_KEY, [entry, ...list].slice(0, 100));
}

export function removeFromHistory(type: MediaType, id: number): void {
  writeRaw(
    HISTORY_KEY,
    getHistory().filter(h => !(h.type === type && h.id === id))
  );
}

/* ── Playback progress ─────────────────────────────────────────────────── */

export interface ProgressRecord {
  seconds: number;
  duration: number | null;
  updatedAt: number;
}

export function progressKey(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
): string {
  return type === 'tv' && season && episode
    ? `${PROGRESS_KEY_PREFIX}:tv:${id}:${season}:${episode}`
    : `${PROGRESS_KEY_PREFIX}:movie:${id}`;
}

export function getProgress(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
): ProgressRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = progressKey(type, id, season, episode);
    let raw = window.localStorage.getItem(key);
    if (!raw) {
      const legacyKey = key.replace('bakastream:', 'skystream:');
      raw = window.localStorage.getItem(legacyKey);
    }
    return raw ? (JSON.parse(raw) as ProgressRecord) : null;
  } catch {
    return null;
  }
}

export function saveProgress(
  type: MediaType,
  id: number,
  seconds: number,
  duration: number | null,
  season?: number | null,
  episode?: number | null
): void {
  const cleanSeconds = Math.floor(seconds);
  const cleanDuration = duration ? Math.floor(duration) : null;
  writeRaw(progressKey(type, id, season, episode), {
    seconds: cleanSeconds,
    duration: cleanDuration,
    updatedAt: Date.now(),
  } satisfies ProgressRecord);

  // Keep matching Continue Watching entry synchronized with live timestamps
  const list = getHistory();
  const idx = list.findIndex(h => h.type === type && h.id === id);
  if (idx >= 0) {
    const updated = [...list];
    updated[idx] = {
      ...updated[idx],
      progressSeconds: cleanSeconds,
      durationSeconds: cleanDuration ?? updated[idx].durationSeconds,
      season: season ?? updated[idx].season,
      episode: episode ?? updated[idx].episode,
      watchedAt: Date.now(),
    };
    writeRaw(HISTORY_KEY, updated);
  }
}

export function clearProgress(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(progressKey(type, id, season, episode));
    notify();
  } catch {
    // non-fatal
  }
}

/* ── Player Preferences & Library Backup ──────────────────────────────── */

export function getPreferredAudioLanguage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(PREF_LANG_KEY);
  } catch {
    return null;
  }
}

export function setPreferredAudioLanguage(langKey: string): void {
  if (typeof window === 'undefined' || !langKey || langKey === 'original') return;
  try {
    window.localStorage.setItem(PREF_LANG_KEY, langKey);
  } catch {
    // non-fatal
  }
}

export function getAutoSwitchPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(PREF_AUTOSWITCH_KEY);
    return val === null ? true : val !== 'false';
  } catch {
    return true;
  }
}

export function setAutoSwitchPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREF_AUTOSWITCH_KEY, String(enabled));
  } catch {
    // non-fatal
  }
}

export function exportLibraryPayload(): string {
  return JSON.stringify(
    {
      app: 'BakaStream',
      version: 1,
      exportedAt: new Date().toISOString(),
      watchlist: getWatchlist(),
      history: getHistory(),
    },
    null,
    2
  );
}

export function importLibraryPayload(raw: string): { watchlistCount: number; historyCount: number } {
  const parsed = JSON.parse(raw) as {
    watchlist?: unknown;
    history?: unknown;
  };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup format.');
  }

  let watchlistCount = 0;
  let historyCount = 0;

  if (Array.isArray(parsed.watchlist)) {
    const existing = getWatchlist();
    const seen = new Set(existing.map(i => `${i.type}-${i.id}`));
    const valid = parsed.watchlist.filter(
      (i): i is WatchlistItem =>
        Boolean(i && typeof i === 'object' && typeof i.id === 'number' && (i.type === 'movie' || i.type === 'tv'))
    );
    const merged = [...existing];
    for (const item of valid) {
      const k = `${item.type}-${item.id}`;
      if (!seen.has(k)) {
        seen.add(k);
        merged.push({ ...item, status: item.status || 'plan_to_watch' });
        watchlistCount++;
      }
    }
    writeRaw(WATCHLIST_KEY, merged.slice(0, 300));
  }

  if (Array.isArray(parsed.history)) {
    const existing = getHistory();
    const seen = new Set(existing.map(i => `${i.type}-${i.id}`));
    const valid = parsed.history.filter(
      (i): i is HistoryEntry =>
        Boolean(i && typeof i === 'object' && typeof i.id === 'number' && (i.type === 'movie' || i.type === 'tv'))
    );
    const merged = [...existing];
    for (const item of valid) {
      const k = `${item.type}-${item.id}`;
      if (!seen.has(k)) {
        seen.add(k);
        merged.push(item);
        historyCount++;
      }
    }
    writeRaw(HISTORY_KEY, merged.slice(0, 100));
  }

  return { watchlistCount, historyCount };
}

/* ── Raw writers (mutation + notify) ───────────────────────────────────── */

function writeRaw(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notify();
  } catch {
    // storage unavailable — non-fatal
  }
}
