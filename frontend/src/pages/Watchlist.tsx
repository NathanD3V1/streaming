import { Bookmark, Clapperboard, Trash2, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import {
  getWatchlist,
  removeFromWatchlist,
  WATCHLIST_EVENT,
  watchlistToMediaItem,
  type WatchlistEntry,
} from '../lib/watchlist';

type FilterTab = 'all' | 'movie' | 'tv';

export default function Watchlist() {
  const [entries, setEntries] = useState<WatchlistEntry[]>(() => getWatchlist());
  const [filter, setFilter] = useState<FilterTab>('all');

  useEffect(() => {
    const sync = () => setEntries(getWatchlist());
    window.addEventListener(WATCHLIST_EVENT, sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener(WATCHLIST_EVENT, sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const filtered = entries.filter((entry) => filter === 'all' || entry.type === filter);

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
            <Bookmark className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white sm:text-3xl">Minha Lista</h1>
            <p className="text-xs text-gray-400 sm:text-sm">
              Conteúdos salvos para assistir mais tarde ({entries.length})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              filter === 'all'
                ? 'bg-amber-400 text-black'
                : 'border border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            Tudo ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('movie')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              filter === 'movie'
                ? 'bg-amber-400 text-black'
                : 'border border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Clapperboard className="h-3.5 w-3.5" />
            Filmes
          </button>
          <button
            type="button"
            onClick={() => setFilter('tv')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              filter === 'tv'
                ? 'bg-amber-400 text-black'
                : 'border border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Tv className="h-3.5 w-3.5" />
            Séries e Animes
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
          <Bookmark className="mb-3 h-10 w-10 text-amber-400/60" />
          <h2 className="text-lg font-bold text-white">Sua lista está vazia</h2>
          <p className="mt-1 max-w-md text-sm text-gray-400">
            Toque em <strong>Salvar</strong> nos destaques ou na página de detalhes de qualquer filme, série ou anime para guardar aqui.
          </p>
          <Link
            to="/"
            className="mt-6 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-amber-300"
          >
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
          {filtered.map((entry) => (
            <div key={`${entry.type}-${entry.id}`} className="group relative">
              <MediaCard item={watchlistToMediaItem(entry)} />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeFromWatchlist(entry.id, entry.type);
                }}
                className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/80 text-gray-300 transition-colors hover:border-red-400/60 hover:bg-red-500/80 hover:text-white"
                title="Remover da Minha Lista"
                aria-label={`Remover ${entry.title} da Minha Lista`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
