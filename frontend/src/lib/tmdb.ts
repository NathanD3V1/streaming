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
  credits?: { cast?: CastMember[] };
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

export async function getCatalog(path: string, signal?: AbortSignal) {
  const response = await fetch(`/api/tmdb/${path}`, { signal });
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo.');

  const data = (await response.json()) as TmdbResponse & { error?: string };
  if (data.error) throw new Error(data.error);
  
  return (data.results ?? []).filter((item) => item.poster_path || item.backdrop_path);
}

export const fallbackReleases: MediaItem[] = [
  {
    id: 969681,
    title: 'Homem-Aranha: Um Novo Dia',
    poster_path: '/x0nvYzQpyJc5pdT9lMnkMuYAg0O.jpg',
    backdrop_path: '/qeQJx07rK2xm8SD2sJxFKhE7gs0.jpg',
    release_date: '2026-07-29',
    vote_average: 7.8,
    overview: 'Peter Parker tenta conciliar a vida de herói com uma nova ameaça à cidade e às pessoas que ama.',
  },
  {
    id: 1204680,
    title: 'Coyote vs. Acme',
    poster_path: '/fqnp3doSeUFLGUFIolHVPA41O4E.jpg',
    backdrop_path: '/l9mFW9HQnAZ4r1ChZJHoOT3jaal.jpg',
    release_date: '2026-08-20',
    vote_average: 7.6,
    overview: 'Depois de uma vida inteira de produtos defeituosos, Coyote decide levar a Acme aos tribunais.',
  },
  {
    id: 1368337,
    title: 'A Odisseia',
    poster_path: '/muMwJAiMtReEHLKpKMWt2rMkYF7.jpg',
    backdrop_path: '/iuylzRSllrGn7YB322kwKoOVMcq.jpg',
    release_date: '2026-07-15',
    vote_average: 8.0,
    overview: 'Odisseu enfrenta monstros e deuses em sua longa jornada de volta a Ítaca.',
  },
  {
    id: 1288445,
    title: 'Código: Vingança',
    poster_path: '/gVZgjKIsXZOT3cNZm5PJZBtQRaG.jpg',
    backdrop_path: '/e2QAGrEmbpmZpMymDRkDisJkvg9.jpg',
    release_date: '2026-08-19',
    vote_average: 6.4,
  },
  {
    id: 1375646,
    title: 'Zona Zero',
    poster_path: '/5tQ8kDNk00HPuVb43pZH1BmcNWQ.jpg',
    backdrop_path: '/hpBGCnzOvdtQoMyE48gvwp2y5yx.jpg',
    release_date: '2026-05-21',
    vote_average: 8.1,
  },
  {
    id: 1108427,
    title: 'Moana',
    poster_path: '/sUkilgOKAGjw9c7OsRPLa392MOw.jpg',
    backdrop_path: '/c6BPbkO5Npt1OdwttAxCFo06wtH.jpg',
    release_date: '2026-07-08',
    vote_average: 7.0,
  },
];
