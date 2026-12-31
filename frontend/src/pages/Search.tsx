import { Search as SearchIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import { getCatalog, getMediaType, getTitle, type MediaItem } from '../lib/tmdb';

type TypeFilter = 'all' | 'movie' | 'tv';

const TYPE_FILTERS: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'movie', label: 'Filmes' },
  { id: 'tv', label: 'Séries' },
];

const normalize = (value: string) =>
  value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function Search() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const [inputValue, setInputValue] = useState(query);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [suggestions, setSuggestions] = useState<MediaItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setInputValue(query);
    setTypeFilter('all');
  }, [query]);

  useEffect(() => {
    if (!query) {
      setItems([]);
      const controller = new AbortController();
      getCatalog('trending/week', controller.signal)
        .then((trend) => setSuggestions(trend.slice(0, 12)))
        .catch(() => setSuggestions([]));
      return () => controller.abort();
    }

    const controller = new AbortController();
    setLoading(true);
    setHasError(false);
    getCatalog(`search?q=${encodeURIComponent(query)}`, controller.signal)
      .then(setItems)
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') setHasError(true);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query]);

  // Relevância: título que começa com o termo vem primeiro, depois nota.
  const visibleItems = useMemo(() => {
    const term = normalize(query);
    return items
      .filter((item) => typeFilter === 'all' || getMediaType(item) === typeFilter)
      .slice()
      .sort((a, b) => {
        const score = (item: MediaItem) => {
          const title = normalize(getTitle(item));
          if (title === term) return 3;
          if (title.startsWith(term)) return 2;
          if (title.includes(term)) return 1;
          return 0;
        };
        return score(b) - score(a) || (b.vote_average ?? 0) - (a.vote_average ?? 0);
      });
  }, [items, query, typeFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      navigate(`/buscar?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      <h1 className="mb-4 text-3xl font-black text-white">Buscar</h1>

      <form onSubmit={handleSubmit} className="mb-6 flex w-full max-w-3xl gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            data-search-input
            type="search"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Buscar título..."
            aria-label="Buscar títulos"
            className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-400 focus:border-amber-400"
          />
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-amber-300"
        >
          Buscar
        </button>
      </form>

      {query && !loading && !hasError && (
        <>
          <p className="mb-4 text-sm text-gray-300" aria-live="polite">
            {visibleItems.length === 1
              ? `1 resultado para “${query}”`
              : `${visibleItems.length} resultados para “${query}”`}
          </p>
          <div className="mb-6 flex gap-2" aria-label="Filtrar resultados por tipo">
            {TYPE_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setTypeFilter(filter.id)}
                aria-pressed={typeFilter === filter.id}
                className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                  typeFilter === filter.id
                    ? 'bg-amber-400 font-bold text-black'
                    : 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </>
      )}

      {hasError && (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-200">
          A busca não está disponível agora. Tente novamente em instantes.
        </p>
      )}

      {loading && (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8"
          aria-label="Procurando títulos"
          aria-busy="true"
        >
          {Array.from({ length: 12 }, (_, index) => (
            <div className="aspect-[2/3] animate-pulse rounded-xl bg-white/10" key={index} />
          ))}
        </div>
      )}

      {!loading && query && !hasError && visibleItems.length === 0 && (
        <p className="text-sm text-gray-300">
          Nenhum resultado para “{query}”. Tente outro título.
        </p>
      )}

      {!query && suggestions.length > 0 && (
        <>
          <h2 className="mb-4 border-l-4 border-amber-400 pl-3 text-lg font-extrabold text-white">
            Em alta agora
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {suggestions.map((item) => (
              <MediaCard item={item} key={`suggestion-${item.media_type ?? 'movie'}-${item.id}`} />
            ))}
          </div>
        </>
      )}

      {!query && suggestions.length === 0 && (
        <p className="text-sm text-gray-300">Procure por filmes, séries ou animes do catálogo.</p>
      )}

      {query && !loading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
          {visibleItems.map((item) => (
            <MediaCard item={item} key={`${item.media_type ?? 'movie'}-${item.id}`} />
          ))}
        </div>
      )}
    </section>
  );
}
