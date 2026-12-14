import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import MediaCardSkeleton from '@/components/MediaCardSkeleton';
import BrowseClient from '@/app/search/BrowseClient';
import { CategoryIcon } from '@/components/CategoryIcon';
import { getCategory, fetchCategoryItems, listCategories } from '@/lib/categories';
import { CATEGORY_VISUALS } from '@/lib/categoryMeta';
import { getGenres } from '@/lib/tmdb/server';
import type { Genre } from '@/types';
import '@/app/listing.css';
import './category.css';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; genre?: string; year?: string; sort?: string; type?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) {
    return { title: 'Category Not Found', robots: 'noindex' };
  }

  return {
    title: `Browse ${category.name}`,
    description: category.description,
    alternates: { canonical: `/category/${category.id}` },
  };
}

export const dynamic = 'force-dynamic';

const SKELETONS = Array.from({ length: 18 });

async function CategoryListing({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const genre = sp.genre ? Number(sp.genre) : undefined;
  const year = sp.year ? Number(sp.year) : undefined;
  const sortBy = sp.sort;
  const type = sp.type === 'movie' || sp.type === 'tv' ? sp.type : undefined;

  const result = await fetchCategoryItems(slug, { page, genre, year, sortBy, type });
  if (!result || !result.category) {
    notFound();
  }

  const { category, items, totalPages } = result;

  let genres: Genre[] = [];
  try {
    genres = await getGenres(type || category.type);
  } catch {
    genres = [];
  }

  return <BrowseClient results={items} genres={genres} page={page} totalPages={totalPages} />;
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  const allCategories = listCategories();
  const visual = CATEGORY_VISUALS[category.id];

  return (
    <main className="page-transition listing-head" style={{ paddingTop: 'calc(68px + 1.25rem)' }}>
      <section className="cat-hero" aria-label={category.name}>
        <div className="cat-hero__head">
          <span className="cat-hero__icon" aria-hidden="true">
            <CategoryIcon id={category.id} size={22} />
          </span>
          <div className="cat-hero__copy">
            <span className="cat-hero__eyebrow">{visual?.subtitle ?? category.type}</span>
            <h1 className="cat-hero__title">{category.name}</h1>
            <p className="cat-hero__desc">{category.description}</p>
          </div>
        </div>

        <nav className="cat-hero__rail" aria-label="Switch category">
          {allCategories.map(cat => {
            const isActive = cat.id === category.id;
            return (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                prefetch={false}
                className={`cat-hero__pill ${isActive ? 'cat-hero__pill--active' : ''}`}
              >
                <CategoryIcon id={cat.id} size={13} />
                <span>{cat.shortName}</span>
              </Link>
            );
          })}
        </nav>
      </section>

      <Suspense
        fallback={
          <div className="search-grid-fallback">
            {SKELETONS.map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <CategoryListing params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
