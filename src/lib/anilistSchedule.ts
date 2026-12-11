import type { CalendarEntry } from '@/app/api/calendar/route';

interface AniListScheduleNode {
  id: number;
  airingAt: number;
  episode: number;
  media: {
    id: number;
    title: { english?: string | null; romaji?: string | null; native?: string | null };
    coverImage?: { large?: string | null; extraLarge?: string | null };
    bannerImage?: string | null;
    genres?: string[];
    averageScore?: number | null;
    status?: string | null;
  };
}

function toLocalYMD(tsMs: number): { airDate: string; airTime: string } {
  const d = new Date(tsMs);
  const airDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const airTime = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return { airDate, airTime };
}

async function fetchAniListFromBrowser(): Promise<CalendarEntry[]> {
  if (typeof window === 'undefined') return [];

  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startSec = Math.floor(localMidnight.getTime() / 1000);
  const endSec = startSec + 7 * 86400;

  const fields = `
    id
    airingAt
    episode
    media {
      id
      title { english romaji native }
      coverImage { large extraLarge }
      bannerImage
      genres
      averageScore
      status
    }
  `;

  const query = `
    query ($start: Int, $end: Int) {
      p1: Page(page: 1, perPage: 50) { airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) { ${fields} } }
      p2: Page(page: 2, perPage: 50) { airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) { ${fields} } }
      p3: Page(page: 3, perPage: 50) { airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) { ${fields} } }
    }
  `;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { start: startSec, end: endSec } }),
      signal: ctrl.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Record<string, { airingSchedules?: AniListScheduleNode[] }>;
    };

    const schedules: AniListScheduleNode[] = [
      ...(json.data?.p1?.airingSchedules || []),
      ...(json.data?.p2?.airingSchedules || []),
      ...(json.data?.p3?.airingSchedules || []),
    ];

    const seen = new Set<string>();
    const out: CalendarEntry[] = [];
    for (const item of schedules) {
      if (
        item.media.status &&
        item.media.status !== 'RELEASING' &&
        item.media.status !== 'NOT_YET_RELEASED'
      ) {
        continue;
      }
      const dedupeKey = `${item.media.id}-${item.episode}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const tsMs = item.airingAt * 1000;
      const { airDate, airTime } = toLocalYMD(tsMs);
      const title =
        item.media.title.english || item.media.title.romaji || item.media.title.native || 'Unknown Anime';

      out.push({
        id: `anime-${item.id}`,
        category: 'anime',
        title,
        romajiTitle: item.media.title.romaji || undefined,
        episodeNumber: item.episode,
        airDate,
        airTime,
        airTimestamp: tsMs,
        posterUrl: item.media.coverImage?.extraLarge || item.media.coverImage?.large || null,
        backdropUrl: item.media.bannerImage || null,
        genres: item.media.genres && item.media.genres.length > 0 ? item.media.genres : ['Anime'],
        rating: item.media.averageScore ? item.media.averageScore / 10 : null,
        overview: '',
        status: item.media.status || undefined,
      });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchServerCalendar(): Promise<CalendarEntry[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch('/api/calendar?category=all');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.entries)) {
        return (data.entries as CalendarEntry[]).map(entry => {
          if (entry.category === 'anime' && entry.airTimestamp) {
            const { airDate, airTime } = toLocalYMD(entry.airTimestamp);
            return { ...entry, airDate, airTime };
          }
          return entry;
        });
      }
    } catch {
      if (attempt === 0) await new Promise(r => setTimeout(r, 350));
    }
  }
  return [];
}

/**
 * Loads full 7-day release schedule combining server-resolved K-Drama/C-Drama/TV/Movies
 * with direct browser AniList simulcast schedule (up to 150 weekly anime across all 7 days).
 */
export async function loadFullCalendarSchedule(): Promise<CalendarEntry[]> {
  const [serverEntries, browserAnime] = await Promise.all([
    fetchServerCalendar(),
    fetchAniListFromBrowser(),
  ]);

  const merged =
    browserAnime.length > 0
      ? [...serverEntries.filter(e => e.category !== 'anime'), ...browserAnime]
      : serverEntries;

  merged.sort((a, b) => a.airTimestamp - b.airTimestamp);
  return merged;
}
