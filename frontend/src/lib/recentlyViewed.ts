/**
 * Histórico local de títulos abertos na página de detalhes.
 * É histórico de navegação (não progresso de reprodução): serve para a
 * fileira "Continue explorando" na home. Fica só no navegador.
 */
import { getTitle, type MediaItem, type MediaType } from './tmdb';

export interface RecentlyViewedEntry {
  id: number;
  type: MediaType;
  title: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  viewedAt: number;
}

const STORAGE_KEY = 'cnpjoto_recently_viewed';
const MAX_ENTRIES = 20;
export const RECENTLY_VIEWED_EVENT = 'cnpjoto-recently-viewed-change';

function notify() {
  window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
}

export function getRecentlyViewed(): RecentlyViewedEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(entries: RecentlyViewedEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // localStorage cheio/indisponível — ignora silenciosamente
  }
  notify();
}

export function recordRecentlyViewed(item: MediaItem, type: MediaType): void {
  const entry: RecentlyViewedEntry = {
    id: item.id,
    type,
    title: getTitle(item),
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    vote_average: item.vote_average,
    release_date: item.release_date,
    first_air_date: item.first_air_date,
    viewedAt: Date.now(),
  };
  const rest = getRecentlyViewed().filter(
    (current) => !(current.id === entry.id && current.type === entry.type),
  );
  write([entry, ...rest]);
}

export function removeRecentlyViewed(id: number, type: MediaType): void {
  write(getRecentlyViewed().filter((entry) => !(entry.id === id && entry.type === type)));
}

export function clearRecentlyViewed(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora
  }
  notify();
}

export function recentlyViewedToMediaItem(entry: RecentlyViewedEntry): MediaItem {
  return {
    id: entry.id,
    media_type: entry.type,
    title: entry.type === 'movie' ? entry.title : undefined,
    name: entry.type === 'tv' ? entry.title : undefined,
    poster_path: entry.poster_path,
    backdrop_path: entry.backdrop_path,
    vote_average: entry.vote_average,
    release_date: entry.release_date,
    first_air_date: entry.first_air_date,
  };
}
