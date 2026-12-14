import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import MediaCardSkeleton from '@/components/MediaCardSkeleton';
import BrowseClient from '@/app/search/BrowseClient';
import StateView from '@/components/StateView';
import { getAnime, getGenres } from '@/lib/tmdb/server';
import type { Genre, MediaSummary } from '@/types';
import '../listing.css';
import '../category/[slug]/category.css';

export const metadata: Metadata = {
  title: 'Browse Anime',
  description: 'Browse popular anime series, from ongoing seasonals to all-time classics.',
  alternates: { canonical: '/anime' },
};

export const dynamic = 'force-dynamic';

const SKELETONS = Array.from({ length: 18 });

interface Props {
  searchParams: Promise<{ page?: string; type?: string; genre?: string; year?: string; sort?: string }>;
}

async function AnimeListing({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const type = (sp.type === 'movie' || sp.type === 'tv' ? sp.type : 'all') as 'all' | 'movie' | 'tv';
  const genre = sp.genre ? Number(sp.genre) : undefined;
  const year = sp.year ? Number(sp.year) : undefined;
  const sort = sp.sort;

  let items: MediaSummary[] = [];
  let failed = false;
  try {
    items = await getAnime(page, type, genre, year, sort);
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <StateView
        kind="network"
        title="Couldn't load anime"
        message="TMDB did not respond. If you are running locally, make sure TMDB_API_KEY or TMDB_ACCESS_TOKEN is set in .env.local, then retry."
        actionLabel="Retry"
        actionHref="/anime"
      />
    );
  }

  let genres: Genre[] = [];
  try {
    const [tvGenres, movieGenres] = await Promise.all([
      getGenres('tv').catch(() => []),
      getGenres('movie').catch(() => []),
    ]);
    const map = new Map<number, Genre>();
    [...tvGenres, ...movieGenres].forEach(g => {
      if (g.id !== 16 && !map.has(g.id)) map.set(g.id, g);
    });
    genres = Array.from(map.values());
  } catch {
    genres = [];
  }
  return <BrowseClient results={items} genres={genres} page={page} />;
}

const ANIME_PRESETS = [
  { href: '/anime', label: 'Popular All', match: (sp: { sort?: string; genre?: string; type?: string }) => !sp.sort && !sp.genre && !sp.type },
  { href: '/anime?sort=recent', label: 'Seasonal & New', match: (sp: { sort?: string }) => sp.sort === 'recent' },
  { href: '/anime?genre=10759', label: 'Action & Shonen', match: (sp: { genre?: string }) => sp.genre === '10759' },
  { href: '/anime?sort=vote', label: 'Top Rated', match: (sp: { sort?: string }) => sp.sort === 'vote' },
  { href: '/anime?type=movie', label: 'Anime Movies', match: (sp: { type?: string }) => sp.type === 'movie' },
];

export default async function AnimePage({ searchParams }: Props) {
  const sp = await searchParams;
  return (
    <main className="page-transition listing-head" style={{ paddingTop: 'calc(68px + 1.25rem)' }}>
      <h1 className="visually-hidden">Browse anime</h1>
      <div
        className="cat-hero__rail"
        style={{ maxWidth: '1360px', margin: '0 auto 0.9rem', padding: '0 clamp(1rem, 4vw, 3.5rem)' }}
        role="navigation"
        aria-label="Anime quick filters"
      >
        {ANIME_PRESETS.map(p => (
          <Link
            key={p.href}
            href={p.href}
            prefetch={false}
            className={`cat-hero__pill ${p.match(sp) ? 'cat-hero__pill--active' : ''}`}
          >
            {p.label}
          </Link>
        ))}
      </div>
      <Suspense
        fallback={
          <div className="search-grid-fallback">
            {SKELETONS.map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <AnimeListing searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
