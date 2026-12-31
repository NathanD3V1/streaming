import { apiUrl } from './api';

export type MediaType = 'movie' | 'tv';

export interface MediaItem {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  media_type?: MediaType;
  runtime?: number;
  number_of_seasons?: number;
  seasons?: Season[];
  genres?: Array<{ id: number; name: string }>;
  episode_run_time?: number[];
  credits?: { cast?: CastMember[]; crew?: Array<{ id: number; name: string; job?: string }> };
  release_dates?: { results?: Array<{ iso_3166_1?: string; release_dates?: Array<{ certification?: string }> }> };
  content_ratings?: { results?: Array<{ iso_3166_1?: string; rating?: string }> };
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

export interface Season {
  season_number: number;
  name: string;
  episode_count: number;
}

export interface Episode {
  id: number;
  episode_number: number;
  name: string;
  overview?: string;
  still_path?: string | null;
}

interface TmdbResponse {
  results?: MediaItem[];
}

interface TmdbPaginatedResponse {
  results?: MediaItem[];
  total_pages?: number;
  total_results?: number;
  page?: number;
}

const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

export const getTitle = (item: MediaItem) => item.title || item.name || 'Título indisponível';

export const getYear = (item: MediaItem) => {
  const date = item.release_date || item.first_air_date;
  return date ? date.slice(0, 4) : undefined;
};

export const getMediaType = (item: MediaItem): MediaType =>
  item.media_type === 'tv' || Boolean(item.name && !item.title) ? 'tv' : 'movie';

export const imageUrl = (path: string | null | undefined, size: 'w500' | 'original' = 'w500') =>
  path ? `${IMAGE_BASE_URL}/${size}${path}` : undefined;

export const getBrazilianCertification = (item: MediaItem, type: MediaType) => {
  if (type === 'tv') return item.content_ratings?.results?.find((entry) => entry.iso_3166_1 === 'BR')?.rating || undefined;
  return item.release_dates?.results?.find((entry) => entry.iso_3166_1 === 'BR')?.release_dates?.find((entry) => entry.certification)?.certification || undefined;
};

const catalogCache = new Map<string, { items: MediaItem[]; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function getCatalog(path: string, signal?: AbortSignal) {
  const cached = catalogCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  const response = await fetch(apiUrl(`/api/tmdb/${path}`), { signal });
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo.');

  const data = (await response.json()) as TmdbResponse & { error?: string };
  if (data.error) throw new Error(data.error);

  const items = (data.results ?? []).filter((item) => item.poster_path || item.backdrop_path);
  catalogCache.set(path, { items, expiresAt: Date.now() + CACHE_TTL_MS });
  return items;
}

export function prefetchCatalog(path: string) {
  const cached = catalogCache.get(path);
  if (cached && cached.expiresAt > Date.now()) return;
  getCatalog(path).catch(() => {});
}

export async function getCatalogPaginated(path: string, page = 1, signal?: AbortSignal) {
  const separator = path.includes('?') ? '&' : '?';
  const response = await fetch(apiUrl(`/api/tmdb/${path}${separator}page=${page}`), { signal });
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo.');

  const data = (await response.json()) as TmdbPaginatedResponse & { error?: string };
  if (data.error) throw new Error(data.error);

  return {
    items: (data.results ?? []).filter((item) => item.poster_path || item.backdrop_path),
    totalPages: Math.min(data.total_pages ?? 1, 500),
    totalResults: data.total_results,
    currentPage: data.page ?? page,
  };
}

const detailsCache = new Map<string, { item: MediaItem; expiresAt: number }>();

/** Detalhes com cache curto; usado pela página de detalhes e pelo prefetch dos cards. */
export async function getDetails(type: MediaType, id: number | string, signal?: AbortSignal) {
  const key = `${type}/${id}`;
  const cached = detailsCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.item;

  const response = await fetch(apiUrl(`/api/tmdb/${key}`), { signal });
  if (!response.ok) throw new Error('Não foi possível carregar os detalhes.');

  const item = (await response.json()) as MediaItem & { error?: string };
  if (item.error) throw new Error(item.error);
  detailsCache.set(key, { item, expiresAt: Date.now() + CACHE_TTL_MS });
  return item;
}

/** Pré-carrega os detalhes ao passar o mouse/foco no card. */
export function prefetchDetails(type: MediaType, id: number) {
  const cached = detailsCache.get(`${type}/${id}`);
  if (cached && cached.expiresAt > Date.now()) return;
  getDetails(type, id).catch(() => {});
}

export const GENRES: { id: number; name: string; slug: string }[] = [
  { id: 28, name: 'Ação', slug: 'acao' },
  { id: 35, name: 'Comédia', slug: 'comedia' },
  { id: 12, name: 'Aventura', slug: 'aventura' },
  { id: 27, name: 'Terror', slug: 'terror' },
  { id: 53, name: 'Suspense', slug: 'suspense' },
  { id: 878, name: 'Ficção Científica', slug: 'ficcao-cientifica' },
  { id: 18, name: 'Drama', slug: 'drama' },
  { id: 16, name: 'Animação', slug: 'animacao' },
  { id: 10749, name: 'Romance', slug: 'romance' },
  { id: 80, name: 'Crime', slug: 'crime' },
  { id: 99, name: 'Documentário', slug: 'documentario' },
  { id: 14, name: 'Fantasia', slug: 'fantasia' },
];

/* Fallback local só com título/pôster/data: sem nota nem sinopse inventadas. */
export const fallbackReleases: MediaItem[] = [
  {
    id: 969681,
    title: 'Homem-Aranha: Um Novo Dia',
    poster_path: '/x0nvYzQpyJc5pdT9lMnkMuYAg0O.jpg',
    backdrop_path: '/qeQJx07rK2xm8SD2sJxFKhE7gs0.jpg',
    release_date: '2026-07-29',
  },
  {
    id: 1204680,
    title: 'Coyote vs. Acme',
    poster_path: '/fqnp3doSeUFLGUFIolHVPA41O4E.jpg',
    backdrop_path: '/l9mFW9HQnAZ4r1ChZJHoOT3jaal.jpg',
    release_date: '2026-08-20',
  },
  {
    id: 1368337,
    title: 'A Odisseia',
    poster_path: '/muMwJAiMtReEHLKpKMWt2rMkYF7.jpg',
    backdrop_path: '/iuylzRSllrGn7YB322kwKoOVMcq.jpg',
    release_date: '2026-07-15',
  },
  {
    id: 1288445,
    title: 'Código: Vingança',
    poster_path: '/gVZgjKIsXZOT3cNZm5PJZBtQRaG.jpg',
    backdrop_path: '/e2QAGrEmbpmZpMymDRkDisJkvg9.jpg',
    release_date: '2026-08-19',
  },
  {
    id: 1375646,
    title: 'Zona Zero',
    poster_path: '/5tQ8kDNk00HPuVb43pZH1BmcNWQ.jpg',
    backdrop_path: '/hpBGCnzOvdtQoMyE48gvwp2y5yx.jpg',
    release_date: '2026-05-21',
  },
  {
    id: 1108427,
    title: 'Moana',
    poster_path: '/sUkilgOKAGjw9c7OsRPLa392MOw.jpg',
    backdrop_path: '/c6BPbkO5Npt1OdwttAxCFo06wtH.jpg',
    release_date: '2026-07-08',
  },
];
