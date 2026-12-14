'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  Clapperboard,
  Film,
  Loader2,
  Search,
  Sparkles,
  Star,
  Swords,
  Tv,
  X,
} from 'lucide-react';
import { CategoryIcon } from '@/components/CategoryIcon';
import { posterUrl } from '@/lib/tmdb/image';
import { mediaUrl } from '@/utils/slug';
import type { MediaSummary } from '@/types';
import './CommandSearch.css';

const QUICK_DESTINATIONS = [
  { href: '/anime', label: 'Anime', icon: Swords, categoryId: 'anime' },
  { href: '/category/bollywood', label: 'Bollywood', icon: Film, categoryId: 'bollywood' },
  { href: '/category/hindi-serials', label: 'Hindi Serials', icon: Tv, categoryId: 'hindi-serials' },
  { href: '/category/kdrama', label: 'K-Dramas', icon: Sparkles, categoryId: 'kdrama' },
  { href: '/movies', label: 'Movies', icon: Clapperboard },
  { href: '/calendar', label: 'Schedule', icon: Calendar },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CommandSearch({ open, onClose }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setActiveIndex(-1);
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const debounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('suggest failed');
        const data = (await res.json()) as { results?: MediaSummary[] };
        setResults(data.results ?? []);
        setActiveIndex(-1);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 170);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  const trimmed = query.trim();
  const searchAllHref = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % results.length);
      return;
    }
    if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex(prev => (prev <= 0 ? results.length - 1 : prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const target =
        activeIndex >= 0 && results[activeIndex] ? mediaUrl(results[activeIndex]) : searchAllHref;
      onClose();
      router.push(target);
    }
  };

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk-dialog">
        <div className="cmdk-input-row">
          {loading ? (
            <Loader2 size={17} className="cmdk-search-icon watch__spinner" />
          ) : (
            <Search size={17} className="cmdk-search-icon" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search movies, anime, Hindi serials, K-dramas..."
            className="cmdk-input"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="cmdk-clear"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
          <button type="button" onClick={onClose} className="cmdk-esc">
            ESC
          </button>
        </div>

        <div className="cmdk-body">
          {trimmed.length < 2 ? (
            <>
              <div className="cmdk-section-label">Quick Jump</div>
              <div className="cmdk-quick-grid">
                {QUICK_DESTINATIONS.map(item => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={false}
                      className="cmdk-quick-item"
                      onClick={onClose}
                    >
                      {item.categoryId ? (
                        <CategoryIcon id={item.categoryId} size={15} className="cmdk-quick-icon" />
                      ) : (
                        <Icon size={15} className="cmdk-quick-icon" />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </>
          ) : results.length > 0 ? (
            <div className="cmdk-list">
              {results.map((item, idx) => {
                const thumb = posterUrl(item.posterPath, 'w185');
                const year = item.releaseDate ? item.releaseDate.slice(0, 4) : null;
                const rating = item.rating && item.rating > 0 ? item.rating.toFixed(1) : null;
                return (
                  <Link
                    key={`${item.type}-${item.id}`}
                    href={mediaUrl(item)}
                    prefetch={false}
                    className={`cmdk-result ${idx === activeIndex ? 'cmdk-result--active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={onClose}
                  >
                    <div className="cmdk-thumb">
                      {thumb ? (
                        <Image src={thumb} alt="" width={38} height={54} sizes="38px" />
                      ) : (
                        <Film size={16} />
                      )}
                    </div>
                    <div className="cmdk-info">
                      <div className="cmdk-title">{item.title}</div>
                      <div className="cmdk-meta">
                        <span className="cmdk-type-tag">
                          {item.type === 'movie' ? 'Movie' : 'Series'}
                        </span>
                        {year && <span>{year}</span>}
                        {rating && (
                          <span className="cmdk-rating">
                            <Star size={11} fill="currentColor" /> {rating}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight size={15} className="cmdk-arrow" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="cmdk-status">
              {loading ? 'Searching catalog…' : `No instant matches for "${trimmed}"`}
            </div>
          )}
        </div>

        <div className="cmdk-footer">
          <span>↑↓ navigate · Enter open</span>
          <Link href={searchAllHref} prefetch={false} className="cmdk-all-btn" onClick={onClose}>
            {trimmed ? `View all results for "${trimmed}"` : 'Open full search'}
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
