'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, X, Clock } from 'lucide-react';
import { useHistory } from '@/hooks/useStoredCollection';
import { removeFromHistory } from '@/lib/storage';
import { backdropUrl, posterUrl } from '@/lib/tmdb/image';
import { watchMovieUrl, watchTVUrl } from '@/utils/slug';
import './ContinueWatchingRow.css';

function formatLeft(progress: number, duration: number | null): string | null {
  if (!duration || duration <= 0 || progress <= 0) return null;
  const remainingMin = Math.max(1, Math.ceil((duration - progress) / 60));
  return `${remainingMin}m left`;
}

export default function ContinueWatchingRow() {
  const history = useHistory();

  if (history.length === 0) return null;

  return (
    <section className="cw-section" aria-label="Continue Watching">
      <div className="cw-section__header">
        <div className="cw-section__title-wrap">
          <Clock size={18} className="cw-section__icon" />
          <h2 className="cw-section__title">Continue Watching</h2>
        </div>
        <Link href="/watchlist" prefetch={false} className="cw-section__link">
          Manage History →
        </Link>
      </div>

      <div className="cw-row">
        {history.slice(0, 12).map(entry => {
          const href =
            entry.type === 'tv'
              ? watchTVUrl(entry.id, entry.season || 1, entry.episode || 1)
              : watchMovieUrl(entry.id);
          const thumb =
            backdropUrl(entry.backdropPath, 'w780') || posterUrl(entry.posterPath, 'w500');
          const pct =
            entry.durationSeconds && entry.durationSeconds > 0
              ? Math.min(98, Math.max(4, Math.round((entry.progressSeconds / entry.durationSeconds) * 100)))
              : 0;
          const leftLabel = formatLeft(entry.progressSeconds, entry.durationSeconds);

          return (
            <div key={`${entry.type}-${entry.id}`} className="cw-card">
              <Link href={href} prefetch={false} className="cw-card__link">
                <div className="cw-card__media">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt={entry.title}
                      fill
                      sizes="(max-width: 640px) 72vw, 280px"
                      className="cw-card__img"
                    />
                  ) : (
                    <div className="cw-card__placeholder" />
                  )}
                  <div className="cw-card__shade" aria-hidden="true" />
                  <div className="cw-card__play" aria-hidden="true">
                    <Play size={18} fill="currentColor" />
                  </div>
                  {entry.type === 'tv' && entry.season && (
                    <span className="cw-card__ep">
                      S{entry.season} E{entry.episode || 1}
                    </span>
                  )}
                  {pct > 0 && (
                    <div className="cw-card__bar" aria-hidden="true">
                      <div className="cw-card__bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>

                <div className="cw-card__meta">
                  <p className="cw-card__title">{entry.title}</p>
                  <p className="cw-card__sub">
                    {leftLabel ?? (entry.type === 'tv' ? 'Resume Episode' : 'Resume Movie')}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                className="cw-card__remove"
                aria-label={`Remove ${entry.title} from history`}
                title="Remove from history"
                onClick={() => removeFromHistory(entry.type, entry.id)}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
