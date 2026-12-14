'use client';

import { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  History,
  PlayCircle,
  Clock,
  CheckCircle2,
  PauseCircle,
  XCircle,
  Trash2,
  Play,
  Search,
  Filter,
  Layers,
  ArrowUpDown,
  Download,
  Upload,
  Share2,
  Copy,
  Check,
} from 'lucide-react';
import MediaCard from '@/components/MediaCard';
import ShelfSelector from '@/components/ShelfSelector';
import FilterDropdown from '@/components/FilterDropdown';
import StateView from '@/components/StateView';
import {
  useWatchlist,
  useHistory,
  useWatchlistCounts,
} from '@/hooks/useStoredCollection';
import {
  removeFromHistory,
  exportLibraryPayload,
  exportSyncCode,
  importLibraryPayload,
  type HistoryEntry,
} from '@/lib/storage';
import type { WatchlistStatus, WatchlistItem } from '@/types';
import './watchlist.css';

type ShelfTab = 'all' | 'watching' | 'plan_to_watch' | 'continue' | 'completed' | 'on_hold' | 'dropped';

export default function WatchlistPage() {
  const [tab, setTab] = useState<ShelfTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaTypeFilter, setMediaTypeFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'rating' | 'az'>('recent');
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncInput, setSyncInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportLibraryPayload();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bakastream-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Full library backup (watchlist, history & resume timestamps) downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { watchlistCount, historyCount, progressCount } = importLibraryPayload(text);
      setBackupNotice(
        `Synced ${watchlistCount} saved titles, ${historyCount} history items, and ${progressCount} episode checkpoints.`
      );
    } catch {
      setBackupNotice('Could not read backup file. Please choose a valid BakaStream JSON export.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopySyncCode = async () => {
    try {
      const code = exportSyncCode();
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setBackupNotice('Sync code copied! Paste it on your phone or another browser under Sync Code.');
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setBackupNotice('Clipboard permission blocked — please copy from Export JSON instead.');
    }
  };

  const handleApplySyncCode = () => {
    if (!syncInput.trim()) return;
    try {
      const { watchlistCount, historyCount, progressCount } = importLibraryPayload(syncInput);
      setSyncInput('');
      setSyncOpen(false);
      setBackupNotice(
        `Synced ${watchlistCount} saved titles, ${historyCount} history items, and ${progressCount} episode checkpoints.`
      );
    } catch {
      setBackupNotice('Invalid sync code. Paste a valid BS1: code or JSON payload.');
    }
  };

  const watchlistItems = useWatchlist();
  const historyItems = useHistory();
  const counts = useWatchlistCounts();

  // Filtered & sorted watchlist items
  const filteredList = useMemo(() => {
    let result = [...watchlistItems];

    // Status filter
    if (tab !== 'all' && tab !== 'continue') {
      result = result.filter(item => (item.status || 'plan_to_watch') === tab);
    }

    // Media type filter
    if (mediaTypeFilter !== 'all') {
      result = result.filter(item => item.type === mediaTypeFilter);
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(item => item.title.toLowerCase().includes(q));
    }

    // Sorting
    switch (sortBy) {
      case 'rating':
        return result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'az':
        return result.sort((a, b) => a.title.localeCompare(b.title));
      case 'recent':
      default:
        return result.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    }
  }, [watchlistItems, tab, mediaTypeFilter, searchQuery, sortBy]);

  // Filtered continue watching history
  const filteredHistory = useMemo(() => {
    if (!searchQuery.trim()) return historyItems;
    const q = searchQuery.toLowerCase().trim();
    return historyItems.filter(item => item.title.toLowerCase().includes(q));
  }, [historyItems, searchQuery]);

  const tabsConfig: Array<{
    id: ShelfTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
    color?: string;
  }> = [
    { id: 'all', label: 'All Saved', count: counts.all, icon: Layers },
    { id: 'watching', label: 'Watching', count: counts.watching, icon: PlayCircle, color: '#10B981' },
    { id: 'plan_to_watch', label: 'Plan to Watch', count: counts.plan_to_watch, icon: Clock, color: 'var(--accent, #F70063)' },
    { id: 'continue', label: 'Continue Watching', count: historyItems.length, icon: History },
    { id: 'completed', label: 'Completed', count: counts.completed, icon: CheckCircle2, color: '#3B82F6' },
    { id: 'on_hold', label: 'On Hold', count: counts.on_hold, icon: PauseCircle, color: '#F59E0B' },
    { id: 'dropped', label: 'Dropped', count: counts.dropped, icon: XCircle, color: '#EF4444' },
  ];

  return (
    <main className="watchlist-page page-transition">
      <header className="watchlist-head">
        <div className="watchlist-head__title-group">
          <h1 className="watchlist-head__title">My Library</h1>
          <p className="watchlist-head__sub">
            Organize and manage your watching progress, shelves, and saved titles.
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="watchlist-controls">
          <div className="watchlist-search">
            <Search size={15} className="watchlist-search__icon" />
            <input
              type="text"
              placeholder="Search in library…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="watchlist-search__input"
            />
            {searchQuery && (
              <button
                type="button"
                className="watchlist-search__clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {tab !== 'continue' && (
            <div className="watchlist-filters">
              <FilterDropdown
                label="Format"
                value={mediaTypeFilter}
                defaultValue="all"
                options={[
                  { value: 'all', label: 'All Formats' },
                  { value: 'movie', label: 'Movies' },
                  { value: 'tv', label: 'Series & Anime' },
                ]}
                onChange={(val) => setMediaTypeFilter(val as 'all' | 'movie' | 'tv')}
                icon={Layers}
                placeholder="All Formats"
              />

              <FilterDropdown
                label="Sort"
                value={sortBy}
                defaultValue="recent"
                options={[
                  { value: 'recent', label: 'Recently Added' },
                  { value: 'rating', label: 'Highest Rated' },
                  { value: 'az', label: 'A–Z Alphabetical' },
                ]}
                onChange={(val) => setSortBy(val as 'recent' | 'rating' | 'az')}
                icon={ArrowUpDown}
                placeholder="Recently Added"
              />
            </div>
          )}

          <div className="watchlist-backup">
            <button
              type="button"
              className={`watchlist-backup__btn ${syncOpen ? 'watchlist-backup__btn--active' : ''}`}
              onClick={() => setSyncOpen(o => !o)}
              aria-expanded={syncOpen}
              title="Transfer watchlist & Continue Watching across devices with a Sync Code"
            >
              <Share2 size={14} /> Sync Code
            </button>
            <button
              type="button"
              className="watchlist-backup__btn"
              onClick={handleExport}
              title="Export watchlist, watch history & episode timestamps as JSON"
            >
              <Download size={14} /> Export
            </button>
            <button
              type="button"
              className="watchlist-backup__btn"
              onClick={() => fileInputRef.current?.click()}
              title="Import watchlist backup JSON"
            >
              <Upload size={14} /> Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={handleImportFile}
            />
          </div>
        </div>
      </header>

      {syncOpen && (
        <section className="watchlist-sync-panel" aria-label="Cross-device library sync">
          <div className="watchlist-sync-panel__info">
            <h3>Cross-Device Sync Code</h3>
            <p>
              Copy your encrypted-compact code to move your Watchlist, Continue Watching, and exact
              episode resume timestamps between phone and desktop.
            </p>
          </div>
          <div className="watchlist-sync-panel__actions">
            <button
              type="button"
              className="watchlist-sync-panel__copy"
              onClick={handleCopySyncCode}
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCode ? 'Copied Code!' : 'Copy My Sync Code'}</span>
            </button>
            <div className="watchlist-sync-panel__paste">
              <input
                type="text"
                placeholder="Paste BS1: sync code here…"
                value={syncInput}
                onChange={e => setSyncInput(e.target.value)}
                className="watchlist-sync-panel__input"
              />
              <button
                type="button"
                className="watchlist-sync-panel__apply"
                onClick={handleApplySyncCode}
                disabled={!syncInput.trim()}
              >
                Merge Sync
              </button>
            </div>
          </div>
        </section>
      )}

      {backupNotice && (
        <div className="watchlist-backup-notice" role="status">
          <span>{backupNotice}</span>
          <button type="button" onClick={() => setBackupNotice(null)} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}

      {/* ── SHELF TABS NAVIGATION ── */}
      <nav className="watchlist-tabs-nav" aria-label="Library shelves">
        <div className="watchlist-tabs-scroll" role="tablist">
          {tabsConfig.map(t => {
            const isActive = tab === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={isActive}
                className={`watchlist-tab ${isActive ? 'watchlist-tab--active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <Icon size={15} style={t.color && !isActive ? { color: t.color } : undefined} />
                <span>{t.label}</span>
                <span className="watchlist-tab__count">{t.count}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── CONTENT AREA: SHELVES (WATCHLIST) ── */}
      {tab !== 'continue' && (
        <>
          {filteredList.length === 0 ? (
            <StateView
              kind="empty"
              title={
                searchQuery
                  ? 'No matching titles found'
                  : tab === 'all'
                  ? 'Your library is empty'
                  : `No titles in ${tabsConfig.find(t => t.id === tab)?.label}`
              }
              message={
                searchQuery
                  ? 'Try searching with different keywords.'
                  : 'Add series or movies to this shelf using the bookmark or shelf button on any poster.'
              }
              actionLabel="Browse Popular Titles"
              actionHref="/movies"
            />
          ) : (
            <div className="watchlist-grid">
              {filteredList.map(item => (
                <div key={`${item.type}-${item.id}`} className="watchlist-card-container">
                  <MediaCard content={item} />
                  <div className="watchlist-card__shelf-bar">
                    <ShelfSelector content={item} variant="dropdown" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── CONTENT AREA: CONTINUE WATCHING (HISTORY) ── */}
      {tab === 'continue' && (
        <>
          {filteredHistory.length === 0 ? (
            <StateView
              kind="empty"
              title={searchQuery ? 'No watch history matches' : 'Nothing watched yet'}
              message="Titles you start watching will automatically appear here with your playback progress."
              actionLabel="Explore Trending Content"
              actionHref="/"
            />
          ) : (
            <div className="history-list">
              {filteredHistory.map(h => {
                const pct = h.durationSeconds
                  ? Math.min(100, (h.progressSeconds / h.durationSeconds) * 100)
                  : 0;
                const resumeHref =
                  h.type === 'tv' && h.season && h.episode
                    ? `/watch/tv/${h.id}/${h.season}/${h.episode}`
                    : `/watch/${h.type}/${h.id}`;
                const detailHref = h.type === 'movie' ? `/movie/${h.id}` : `/tv/${h.id}`;

                return (
                  <div key={`${h.type}-${h.id}`} className="history-item">
                    <Link
                      href={resumeHref}
                      className="history-item__play"
                      aria-label={`Resume ${h.title}`}
                    >
                      <Play size={18} fill="currentColor" />
                    </Link>
                    <Link href={detailHref} className="history-item__body">
                      <p className="history-item__title">{h.title}</p>
                      <p className="history-item__meta">
                        {h.type === 'tv' && h.season ? `S${h.season}·E${h.episode} · ` : ''}
                        {h.progressSeconds > 0
                          ? `${Math.round(h.progressSeconds / 60)} min in${pct ? ` · ${Math.round(pct)}%` : ''}`
                          : 'Not started'}
                      </p>
                      {pct > 0 && (
                        <div className="history-item__bar">
                          <div
                            className="history-item__bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </Link>
                    <div className="history-item__actions">
                      <ShelfSelector content={h} variant="dropdown" />
                      <button
                        className="history-item__remove"
                        aria-label={`Remove ${h.title} from history`}
                        title="Remove from history"
                        onClick={() => removeFromHistory(h.type, h.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
