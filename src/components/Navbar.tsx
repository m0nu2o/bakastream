'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  Menu,
  X,
  Home,
  Film,
  Tv,
  Sparkles,
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Layers,
  Clapperboard,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import BakaLogo from '@/components/BakaLogo';
import CommandSearch from '@/components/CommandSearch';
import { CategoryIcon } from '@/components/CategoryIcon';
import { CATEGORY_GROUPS, CATEGORY_VISUALS } from '@/lib/categoryMeta';
import { getGenres } from '@/lib/tmdb/client';
import { TMDB_STATIC_GENRES } from '@/lib/tmdb/genres';
import { CATEGORIES, listCategories } from '@/lib/categories';
import type { Genre } from '@/types';
import './Navbar.css';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/movies', label: 'Movies', icon: Film },
  { href: '/tv', label: 'TV Shows', icon: Tv },
  { href: '/anime', label: 'Anime', icon: Sparkles },
  { href: '/calendar', label: 'Schedule', icon: Calendar },
  { href: '/watchlist', label: 'Watchlist', icon: Bookmark },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [mobileGenresOpen, setMobileGenresOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [genres, setGenres] = useState<Genre[]>(TMDB_STATIC_GENRES);
  const [catFilter, setCatFilter] = useState<'all' | 'cinema' | 'dramas' | 'animation'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const categories = listCategories();
  const categoriesRef = useRef<HTMLDivElement>(null);
  const genresRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCategoriesOpen(false);
        setGenresOpen(false);
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  useEffect(() => {
    if (!categoriesOpen && !genresOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (categoriesOpen && categoriesRef.current && !categoriesRef.current.contains(target)) {
        setCategoriesOpen(false);
      }
      if (genresOpen && genresRef.current && !genresRef.current.contains(target)) {
        setGenresOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoriesOpen(false);
        setGenresOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [categoriesOpen, genresOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setGenresOpen(false);
    setCategoriesOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const loadGenres = useCallback(() => {
    if (genres.length > 0) return;
    Promise.all([
      getGenres('movie').catch(() => []),
      getGenres('tv').catch(() => []),
    ])
      .then(([mGenres, tGenres]) => {
        const map = new Map<number, Genre>();
        [...mGenres, ...tGenres].forEach(g => {
          if (!map.has(g.id)) map.set(g.id, g);
        });
        setGenres(Array.from(map.values()));
      })
      .catch(() => setGenres([]));
  }, [genres.length]);

  useEffect(() => {
    loadGenres();
  }, [loadGenres]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const genreHref = (g: Genre) => `/search?genre=${g.id}`;

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="navbar__inner">
          <Link href="/" prefetch={false} className="navbar__logo" aria-label="BakaStream home">
            <BakaLogo size={32} />
            <div className="navbar__logo-text-box">
              <span className="navbar__logo-main">
                <span className="navbar__logo-accent">BAKA</span>STREAM
              </span>
            </div>
          </Link>

          <nav className="navbar__links" aria-label="Primary Navigation">
            {NAV_LINKS.map(link => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className={`navbar__link ${isActive(link.href) ? 'navbar__link--active' : ''}`}
                >
                  <Icon size={14} className="navbar__link-icon" />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {/* Categories Dropdown */}
            <div
              ref={categoriesRef}
              className={`navbar__dropdown ${categoriesOpen ? 'navbar__dropdown--open' : ''}`}
              onMouseLeave={() => setCategoriesOpen(false)}
            >
              <button
                className={`navbar__link navbar__dropdown-toggle ${pathname.startsWith('/category') ? 'navbar__link--active' : ''}`}
                onClick={() => {
                  setCategoriesOpen(o => !o);
                  setGenresOpen(false);
                }}
                aria-expanded={categoriesOpen}
                aria-haspopup="true"
              >
                <LayoutGrid size={14} className="navbar__link-icon" />
                <span>Categories</span>
                <ChevronDown size={13} className={`navbar__dropdown-chevron ${categoriesOpen ? 'navbar__dropdown-chevron--open' : ''}`} />
              </button>
              {categoriesOpen && (
                <div className="navbar__dropdown-menu navbar__dropdown-menu--categories">
                  <div className="navbar__dropdown-top">
                    <div className="navbar__cat-tabs" role="tablist" aria-label="Category Groups">
                      {([
                        ['all', 'All'],
                        ['cinema', 'Cinema'],
                        ['dramas', 'Dramas'],
                        ['animation', 'Anime'],
                      ] as const).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={catFilter === key}
                          className={`navbar__cat-tab ${catFilter === key ? 'navbar__cat-tab--active' : ''}`}
                          onClick={() => setCatFilter(key)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <Link
                      href="/search"
                      prefetch={false}
                      className="navbar__dropdown-all-link"
                      onClick={() => setCategoriesOpen(false)}
                    >
                      Directory <ChevronRight size={12} />
                    </Link>
                  </div>
                  <div className="navbar__cat-sections">
                    {CATEGORY_GROUPS.filter(g => catFilter === 'all' || g.key === catFilter).map(group => (
                      <div key={group.key} className="navbar__cat-group">
                        {catFilter === 'all' && (
                          <div className="navbar__cat-group-label">{group.label}</div>
                        )}
                        <div className="navbar__cat-grid">
                          {group.ids.map(id => {
                            const cat = CATEGORIES[id];
                            if (!cat) return null;
                            const visual = CATEGORY_VISUALS[id];
                            const active = pathname === `/category/${id}`;
                            return (
                              <Link
                                key={id}
                                href={`/category/${id}`}
                                prefetch={false}
                                className={`navbar__cat-card ${active ? 'navbar__cat-card--active' : ''}`}
                                onClick={() => setCategoriesOpen(false)}
                              >
                                <span className="navbar__cat-icon-box" aria-hidden="true">
                                  <CategoryIcon id={id} size={15} />
                                </span>
                                <span className="navbar__cat-text">
                                  <span className="navbar__cat-title">{cat.shortName}</span>
                                  <span className="navbar__cat-sub">{visual?.subtitle ?? cat.type}</span>
                                </span>
                                <ChevronRight size={13} className="navbar__cat-chevron" aria-hidden="true" />
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Genres Dropdown */}
            <div
              ref={genresRef}
              className={`navbar__dropdown ${genresOpen ? 'navbar__dropdown--open' : ''}`}
              onMouseEnter={loadGenres}
              onMouseLeave={() => setGenresOpen(false)}
            >
              <button
                className={`navbar__link navbar__dropdown-toggle ${pathname.startsWith('/genre') ? 'navbar__link--active' : ''}`}
                onClick={() => {
                  setGenresOpen(o => !o);
                  setCategoriesOpen(false);
                }}
                aria-expanded={genresOpen}
                aria-haspopup="true"
              >
                <Layers size={14} className="navbar__link-icon" />
                <span>Genres</span>
                <ChevronDown size={13} className={`navbar__dropdown-chevron ${genresOpen ? 'navbar__dropdown-chevron--open' : ''}`} />
              </button>
              {genresOpen && (
                <div className="navbar__dropdown-menu navbar__dropdown-menu--genres">
                  <div className="navbar__dropdown-top">
                    <span className="navbar__dropdown-header">Browse By Genre</span>
                    <Link
                      href="/search"
                      prefetch={false}
                      className="navbar__dropdown-all-link"
                      onClick={() => setGenresOpen(false)}
                    >
                      Advanced Filters <ChevronRight size={12} />
                    </Link>
                  </div>
                  <div className="navbar__dropdown-grid">
                    {genres.length === 0 && <span className="navbar__dropdown-empty">Loading genres…</span>}
                    {genres.map(g => (
                      <Link
                        key={g.id}
                        href={genreHref(g)}
                        prefetch={false}
                        className="navbar__dropdown-pill"
                        onClick={() => setGenresOpen(false)}
                      >
                        <span className="navbar__dropdown-dot" />
                        <span className="navbar__dropdown-label">{g.name}</span>
                        <ChevronRight size={12} className="navbar__pill-chevron" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          <div className="navbar__actions">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="navbar__search-capsule"
              aria-label="Quick search (Ctrl+K)"
            >
              <Search size={15} />
              <span className="navbar__search-text">Search…</span>
              <kbd className="navbar__search-kbd">Ctrl K</kbd>
            </button>
            <ThemeToggle />
            <button
              className="navbar__burger"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(o => !o)}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer — redesigned, not a shrunken navbar */}
      {mobileOpen && (
        <div className="mobile-nav" role="dialog" aria-label="Navigation menu">
          <nav className="mobile-nav__links">
            {NAV_LINKS.map(link => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className={`mobile-nav__link ${isActive(link.href) ? 'mobile-nav__link--active' : ''}`}
                >
                  <Icon size={22} />
                  {link.label}
                </Link>
              );
            })}
            <button
              className={`mobile-nav__link mobile-nav__link--toggle ${pathname.startsWith('/category') ? 'mobile-nav__link--active' : ''}`}
              onClick={() => setMobileCategoriesOpen(o => !o)}
              aria-expanded={mobileCategoriesOpen}
            >
              <Film size={22} />
              Categories
              <ChevronDown
                size={18}
                className={`mobile-nav__chevron ${mobileCategoriesOpen ? 'mobile-nav__chevron--open' : ''}`}
              />
            </button>
            {mobileCategoriesOpen && (
              <div className="mobile-nav__genres">
                {categories.map(c => (
                  <Link
                    key={c.id}
                    href={`/category/${c.id}`}
                    prefetch={false}
                    className={`mobile-nav__genre mobile-nav__genre--cat ${pathname === `/category/${c.id}` ? 'mobile-nav__genre--active' : ''}`}
                  >
                    <CategoryIcon id={c.id} size={14} className="mobile-nav__cat-icon" />
                    <span>{c.shortName}</span>
                  </Link>
                ))}
              </div>
            )}
            <button
              className={`mobile-nav__link mobile-nav__link--toggle ${pathname.startsWith('/genre') ? 'mobile-nav__link--active' : ''}`}
              onClick={() => setMobileGenresOpen(o => !o)}
              aria-expanded={mobileGenresOpen}
            >
              <Clapperboard size={22} />
              Genres
              <ChevronDown
                size={18}
                className={`mobile-nav__chevron ${mobileGenresOpen ? 'mobile-nav__chevron--open' : ''}`}
              />
            </button>
            {mobileGenresOpen && (
              <div className="mobile-nav__genres">
                {genres.length === 0 && <span className="mobile-nav__genre-empty">Loading…</span>}
                {genres.map(g => (
                  <Link key={g.id} href={genreHref(g)} prefetch={false} className="mobile-nav__genre">
                    {g.name}
                  </Link>
                ))}
              </div>
            )}
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', padding: '1rem 0.5rem', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Use the palette icon in the top bar to change themes.</span>
          </div>
          <p className="mobile-nav__footnote">Movies &amp; series. Metadata by TMDB.</p>
        </div>
      )}
      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
