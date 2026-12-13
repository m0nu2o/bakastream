'use client';

import { useEffect, useState } from 'react';
import { Volume2, Loader2 } from 'lucide-react';
import {
  extractDirectStreams,
  type DirectLanguageOption,
} from '@/lib/player/directExtractor';
import { normalizeLanguage } from '@/lib/languages';

interface Props {
  type: 'movie' | 'tv';
  id: number;
  season?: number;
  episode?: number;
  originalLanguage?: string | null;
}

export default function DetailLanguages({
  type,
  id,
  season,
  episode,
  originalLanguage,
}: Props) {
  const [languages, setLanguages] = useState<DirectLanguageOption[] | null>(null);
  const orig = normalizeLanguage(originalLanguage);
  const origKey = orig?.label.toLowerCase();

  useEffect(() => {
    let cancelled = false;
    extractDirectStreams({
      type,
      id,
      season: type === 'tv' ? (season ?? 1) : undefined,
      episode: type === 'tv' ? (episode ?? 1) : undefined,
      originalLanguage,
    })
      .then(res => {
        if (!cancelled) {
          setLanguages(res.availableLanguages);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLanguages([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [type, id, season, episode, originalLanguage]);

  const origBadgeFlag = orig?.flag === '🌐' && orig.code === 'en' ? '🇺🇸' : (orig?.flag ?? '🌐');
  const verifiedList = languages ?? [];
  const hasVerifiedHindi = verifiedList.some(l => l.key === 'hindi');
  const isHindiOriginal = origKey === 'hindi';

  return (
    <div className="detail-hero__languages" aria-label="Available audio languages">
      <span className="detail-hero__languages-title">
        <Volume2 size={13} /> Available Languages:
      </span>
      <div className="detail-hero__languages-list">
        {languages === null ? (
          <>
            {orig && (
              <span className={`badge ${isHindiOriginal ? 'badge--accent' : 'badge--muted'}`}>
                {origBadgeFlag} {orig.label} (Original)
              </span>
            )}
            <span className="badge badge--muted" style={{ opacity: 0.75 }}>
              <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} /> Checking dubs…
            </span>
          </>
        ) : verifiedList.length > 0 ? (
          <>
            {hasVerifiedHindi && (
              <span className={`badge ${isHindiOriginal ? 'badge--accent' : 'badge--hindi'}`}>
                🇮🇳 Hindi {isHindiOriginal ? '(Original)' : '(Dubbed)'}
              </span>
            )}
            {verifiedList
              .filter(l => l.key !== 'hindi')
              .map(lang => (
                <span key={lang.key} className="badge badge--muted">
                  {lang.flag} {lang.label}
                  {origKey && lang.key === origKey ? ' (Original)' : ''}
                </span>
              ))}
          </>
        ) : orig ? (
          <span className={`badge ${isHindiOriginal ? 'badge--accent' : 'badge--muted'}`}>
            {origBadgeFlag} {orig.label} (Original)
          </span>
        ) : (
          <span className="badge badge--muted">🌐 Multi / Original</span>
        )}
      </div>
    </div>
  );
}
