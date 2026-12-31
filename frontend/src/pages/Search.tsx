import { Clock, Search as SearchIcon, TrendingUp, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import SkeletonGrid from '../components/SkeletonGrid';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
  SEARCH_HISTORY_EVENT,
} from '../lib/searchHistory';
import { getCatalog, getMediaType, getTitle, getYear, imageUrl, type MediaItem } from '../lib/tmdb';

type TypeFilter = 'all' | 'movie' | 'tv';

const TYPE_FILTERS: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'movie', label: 'Filmes' },
  { id: 'tv', label: 'Séries' },
];

const normalize = (value: string) =>
  value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const SUGGESTION_DEBOUNCE_MS = 300;

export default function Search() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const [inputValue, setInputValue] = useState(query);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());
  const [suggestions, setSuggestions] = useState<MediaItem[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(query);
    setTypeFilter('all');
    setSuggestionsOpen(false);
  }, [query]);

  useEffect(() => {
    const sync = () => setRecentSearches(getRecentSearches());
    window.addEventListener(SEARCH_HISTORY_EVENT, sync);
    return () => window.removeEventListener(SEARCH_HISTORY_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!query) {
      setItems([]);
      const controller = new AbortController();
      getCatalog('trending/week', controller.signal)
        .then((trend) => setTrending(trend.slice(0, 12)))
        .catch(() => setTrending([]));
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

  // Sugestões enquanto digita, com debounce, a partir da mesma busca.
  const typedTerm = inputValue.trim();
  useEffect(() => {
    if (typedTerm.length < 2 || typedTerm === query) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getCatalog(`search?q=${encodeURIComponent(typedTerm)}`, controller.signal)
        .then((results) => {
          const term = normalize(typedTerm);
          const ranked = results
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
            })
            .slice(0, 6);
          setSuggestions(ranked);
          setActiveSuggestion(-1);
        })
        .catch(() => setSuggestions([]));
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [typedTerm, query]);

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

  const runSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    setSuggestionsOpen(false);
    navigate(`/buscar?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestionsOpen && activeSuggestion >= 0 && suggestions[activeSuggestion]) {
      const item = suggestions[activeSuggestion];
      addRecentSearch(typedTerm);
      setSuggestionsOpen(false);
      navigate(`/detalhes/${getMediaType(item)}/${item.id}`);
      return;
    }
    runSearch(inputValue);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSuggestionsOpen(false);
      return;
    }
    if (!suggestionsOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestion((current) => (current + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestion((current) =>
        current <= 0 ? suggestions.length - 1 : current - 1,
      );
    }
  };

  const showSuggestions = suggestionsOpen && typedTerm.length >= 2 && typedTerm !== query && suggestions.length > 0;
  const showRecent = !query && recentSearches.length > 0;

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      <h1 className="mb-4 text-3xl font-black text-white">Buscar</h1>

      <form onSubmit={handleSubmit} className="relative mb-6 flex w-full max-w-3xl gap-2" role="search">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-300" />
          <input
            ref={inputRef}
            data-search-input
            type="search"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setSuggestionsOpen(true);
            }}
            onFocus={() => setSuggestionsOpen(true)}
            onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 150)}
            onKeyDown={handleInputKeyDown}
            placeholder="Buscar título..."
            aria-label="Buscar títulos"
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls="busca-sugestoes"
            aria-activedescendant={
              activeSuggestion >= 0 ? `busca-sugestao-${activeSuggestion}` : undefined
            }
            autoComplete="off"
            className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-300 focus:border-amber-400"
          />

          {showSuggestions && (
            <ul
              id="busca-sugestoes"
              role="listbox"
              aria-label="Sugestões de busca"
              className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-white/15 bg-zinc-900 shadow-2xl shadow-black/60"
            >
              {suggestions.map((item, index) => {
                const poster = imageUrl(item.poster_path);
                const year = getYear(item);
                return (
                  <li key={`suggestion-${item.media_type ?? 'movie'}-${item.id}`} role="option" aria-selected={index === activeSuggestion} id={`busca-sugestao-${index}`}>
                    <Link
                      to={`/detalhes/${getMediaType(item)}/${item.id}`}
                      onClick={() => addRecentSearch(typedTerm)}
                      onMouseEnter={() => setActiveSuggestion(index)}
                      className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${
                        index === activeSuggestion ? 'bg-amber-400/15' : 'hover:bg-white/5'
                      }`}
                    >
                      {poster ? (
                        <img src={poster} alt="" loading="lazy" decoding="async" className="h-14 w-10 shrink-0 rounded-md object-cover" />
                      ) : (
                        <span className="poster-placeholder h-14 w-10 shrink-0 rounded-md" aria-hidden="true" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-white">{getTitle(item)}</span>
                        <span className="block text-xs text-gray-300">
                          {getMediaType(item) === 'tv' ? 'Série' : 'Filme'}
                          {year ? ` • ${year}` : ''}
                          {item.vote_average && item.vote_average > 0 ? ` • ★ ${item.vote_average.toFixed(1)}` : ''}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-amber-300"
        >
          Buscar
        </button>
      </form>

      {showRecent && (
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-300">
              <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Buscas recentes
            </h2>
            <button
              type="button"
              onClick={() => clearRecentSearches()}
              className="rounded-full px-2.5 py-1 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              Limpar
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 py-1 pl-3.5 pr-1.5 text-sm font-semibold text-gray-200"
              >
                <button type="button" onClick={() => runSearch(term)} className="hover:text-white">
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearch(term)}
                  aria-label={`Remover busca recente ${term}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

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

      {loading && <SkeletonGrid count={12} label="Procurando títulos" />}

      {!loading && query && !hasError && visibleItems.length === 0 && (
        <p className="text-sm text-gray-300">
          Nenhum resultado para “{query}”. Tente outro título.
        </p>
      )}

      {!query && trending.length > 0 && (
        <>
          <h2 className="mb-4 flex items-center gap-2 border-l-4 border-amber-400 pl-3 text-lg font-extrabold text-white">
            <TrendingUp className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Em alta agora
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {trending.map((item) => (
              <MediaCard item={item} key={`trending-${item.media_type ?? 'movie'}-${item.id}`} />
            ))}
          </div>
        </>
      )}

      {!query && trending.length === 0 && (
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
