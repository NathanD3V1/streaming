import { getMediaType, getTitle, type MediaItem, type MediaType } from './tmdb';
import { showToast } from './toast';

const WATCHLIST_KEY = 'cnpjoto_watchlist';
export const WATCHLIST_EVENT = 'cnpjoto-watchlist-change';

export interface WatchlistEntry {
  id: number;
  type: MediaType;
  title: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  savedAt: number;
}

function notifyWatchlistChange() {
  window.dispatchEvent(new Event(WATCHLIST_EVENT));
}

export function getWatchlist(): WatchlistEntry[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isInWatchlist(id: number, type?: MediaType): boolean {
  const list = getWatchlist();
  return list.some((entry) => entry.id === id && (!type || entry.type === type));
}

export function toggleWatchlist(item: MediaItem, explicitType?: MediaType): boolean {
  const type = explicitType ?? getMediaType(item);
  const current = getWatchlist();
  const exists = current.some((entry) => entry.id === item.id && entry.type === type);

  let updated: WatchlistEntry[];
  if (exists) {
    updated = current.filter((entry) => !(entry.id === item.id && entry.type === type));
  } else {
    const entry: WatchlistEntry = {
      id: item.id,
      type,
      title: getTitle(item),
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      vote_average: item.vote_average,
      release_date: item.release_date,
      first_air_date: item.first_air_date,
      savedAt: Date.now(),
    };
    updated = [entry, ...current];
  }

  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  notifyWatchlistChange();
  showToast(exists ? `“${getTitle(item)}” removido da Minha Lista` : `“${getTitle(item)}” salvo na Minha Lista`);
  return !exists;
}

export function removeFromWatchlist(id: number, type: MediaType): void {
  const removed = getWatchlist().find((entry) => entry.id === id && entry.type === type);
  try {
    const current = getWatchlist();
    const updated = current.filter((entry) => !(entry.id === id && entry.type === type));
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  notifyWatchlistChange();
  if (removed) showToast(`“${removed.title}” removido da Minha Lista`);
}

export function watchlistToMediaItem(entry: WatchlistEntry): MediaItem {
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
