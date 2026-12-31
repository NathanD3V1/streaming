import { Bookmark, Clapperboard, Trash2, Tv } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
type SortMode = 'recentes' | 'nota' | 'ano' | 'titulo';

const SORT_OPTIONS: Array<{ id: SortMode; label: string }> = [
  { id: 'recentes', label: 'Salvos recentemente' },
  { id: 'nota', label: 'Maior nota' },
  { id: 'ano', label: 'Mais recentes (ano)' },
  { id: 'titulo', label: 'Título (A–Z)' },
];

export default function Watchlist() {
  const [entries, setEntries] = useState<WatchlistEntry[]>(() => getWatchlist());
  const [filter, setFilter] = useState<FilterTab>('all');
  const [sort, setSort] = useState<SortMode>('recentes');

  useEffect(() => {
    const sync = () => setEntries(getWatchlist());
    window.addEventListener(WATCHLIST_EVENT, sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener(WATCHLIST_EVENT, sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const movieCount = entries.filter((entry) => entry.type === 'movie').length;
  const tvCount = entries.length - movieCount;
  const filtered = useMemo(() => {
    const yearOf = (entry: WatchlistEntry) =>
      Number((entry.release_date || entry.first_air_date || '').slice(0, 4)) || 0;
    return entries
      .filter((entry) => filter === 'all' || entry.type === filter)
      .slice()
      .sort((a, b) => {
        if (sort === 'nota') return (b.vote_average ?? 0) - (a.vote_average ?? 0);
        if (sort === 'ano') return yearOf(b) - yearOf(a);
        if (sort === 'titulo') return a.title.localeCompare(b.title, 'pt-BR');
        return b.savedAt - a.savedAt;
      });
  }, [entries, filter, sort]);

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
            <Bookmark className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white sm:text-3xl">Minha Lista</h1>
            <p className="text-xs text-gray-300 sm:text-sm">
              {entries.length === 1
                ? '1 título salvo para assistir mais tarde'
                : `${entries.length} títulos salvos para assistir mais tarde`}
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
            Filmes ({movieCount})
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
            Séries e Animes ({tvCount})
          </button>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <label htmlFor="ordenar-lista" className="text-sm font-semibold text-gray-300">
            Ordenar por
          </label>
          <select
            id="ordenar-lista"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            className="min-h-11 rounded-full border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-gray-200 outline-none transition-colors hover:bg-white/10 focus:border-amber-400 [&>option]:bg-zinc-900"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-sm text-gray-300" aria-live="polite">
            Mostrando {filtered.length} de {entries.length}
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
          <Bookmark className="mb-3 h-10 w-10 text-amber-400/60" />
          <h2 className="text-lg font-bold text-white">
            {entries.length === 0 ? 'Sua lista está vazia' : 'Nada neste filtro'}
          </h2>
          <p className="mt-1 max-w-md text-sm text-gray-300">
            {entries.length === 0 ? (
              <>
                Toque em <strong>Salvar</strong> nos destaques ou na página de detalhes de qualquer filme, série ou anime para guardar aqui.
              </>
            ) : (
              'Você ainda não salvou títulos deste tipo. Explore o catálogo e salve o próximo.'
            )}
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
