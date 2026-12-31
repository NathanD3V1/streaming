import { Clapperboard, ChevronLeft, ChevronRight, Flame, Tv } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import SkeletonGrid from '../components/SkeletonGrid';
import CatalogFilters from '../components/CatalogFilters';
import {
  applyCatalogFilters,
  hasActiveCatalogFilters,
  readCatalogFilters,
  writeCatalogFilters,
  type CatalogFilterState,
} from '../lib/catalogFilters';
import { fallbackReleases, GENRES, getCatalogPaginated, type MediaItem } from '../lib/tmdb';

interface CatalogProps {
  title: string;
  endpoint: string;
  filterMode?: 'movie' | 'tv' | 'trending';
}

const MOVIE_GENRE_FILTERS = GENRES.map((genre) => ({ id: String(genre.id), label: genre.name }));

const CATALOG_FILTERS = {
  movie: [{ id: 'all', label: 'Todos os Filmes' }, ...MOVIE_GENRE_FILTERS],
  tv: [
    { id: 'all', label: 'Todas as Séries' },
    { id: '10759', label: 'Ação & Aventura' },
    { id: '35', label: 'Comédia' },
    { id: '18', label: 'Drama' },
    { id: '80', label: 'Crime' },
    { id: '9648', label: 'Mistério' },
    { id: '10765', label: 'Sci-Fi & Fantasia' },
    { id: '16', label: 'Animação' },
    { id: '10751', label: 'Família' },
    { id: '99', label: 'Documentário' },
    { id: '10764', label: 'Reality' },
    { id: '10766', label: 'Novela' },
  ],
  trending: [{ id: 'all', label: 'Tudo em Alta' }, ...MOVIE_GENRE_FILTERS],
} as const;

const CATALOG_DETAILS = {
  movie: {
    description: 'Filmes para todos os momentos, dos grandes lançamentos aos clássicos.',
    badge: 'Novidades toda semana',
    Icon: Clapperboard,
  },
  tv: {
    description: 'Séries para maratonar, com histórias que prendem do primeiro ao último episódio.',
    badge: 'Séries em destaque',
    Icon: Tv,
  },
  trending: {
    description: 'Os títulos que estão conquistando o público neste momento.',
    badge: 'Mais assistidos agora',
    Icon: Flame,
  },
} as const;

export default function Catalog({ title, endpoint, filterMode }: CatalogProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('pagina')) || 1);
  const activeGenre = searchParams.get('genero') ?? 'all';
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState<number | undefined>(undefined);

  const catalogFilters = readCatalogFilters(searchParams);
  const filtersActive = hasActiveCatalogFilters(catalogFilters);

  const updateParams = (genre: string, nextPage: number, filters = catalogFilters) => {
    const params = new URLSearchParams();
    if (genre !== 'all') params.set('genero', genre);
    if (nextPage > 1) params.set('pagina', String(nextPage));
    writeCatalogFilters(params, filters);
    setSearchParams(params);
  };
  const setActiveGenre = (genre: string) => updateParams(genre, 1);
  const setPage = (nextPage: number) => updateParams(activeGenre, nextPage);
  const setCatalogFilters = (filters: CatalogFilterState) => updateParams(activeGenre, page, filters);

  // Década/nota/ordenação valem sobre os itens carregados nesta página
  // (a API paginada não aceita esses critérios).
  const visibleItems = useMemo(
    () => applyCatalogFilters(items, catalogFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, catalogFilters.decade, catalogFilters.minRating, catalogFilters.sort],
  );

  const details = filterMode ? CATALOG_DETAILS[filterMode] : undefined;
  const filters = filterMode ? CATALOG_FILTERS[filterMode] : [];

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setHasError(false);

    const filteredEndpoint = filterMode && activeGenre !== 'all'
      ? `discover/${filterMode === 'tv' ? 'tv' : 'movie'}?genre=${activeGenre}`
      : endpoint;

    getCatalogPaginated(filteredEndpoint, page, controller.signal)
      .then((result) => {
        setItems(result.items);
        setTotalPages(result.totalPages);
        setTotalResults(result.totalResults);
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setItems(fallbackReleases);
          setTotalPages(1);
          setHasError(true);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [endpoint, page, activeGenre, filterMode]);

  const goToPage = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages: (number | '...')[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);

      if (page < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  const accentColor = 'border-amber-400';
  const btnActive = 'bg-amber-400 text-black font-bold';
  const btnHover = 'hover:bg-amber-400/20 hover:text-amber-300';

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      {details ? (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300`}>
                <details.Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className={`border-l-4 pl-3 text-3xl font-black text-white ${accentColor}`}>{title}</h1>
                <p className="mt-1 pl-3 text-sm text-gray-300">{details.description}</p>
              </div>
            </div>
            <p className="text-xs font-medium text-gray-300">{details.badge}</p>
          </div>

          <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label={`Filtrar ${title}`}>
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveGenre(filter.id)}
                aria-pressed={activeGenre === filter.id}
                className={`min-h-11 shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
                  activeGenre === filter.id
                    ? btnActive
                    : `border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white`
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <h1 className={`mb-8 border-l-4 pl-3 text-3xl font-black ${accentColor}`}>{title}</h1>
      )}

      <CatalogFilters filters={catalogFilters} onChange={setCatalogFilters} />

      {!loading && items.length > 0 && (
        <p className="mb-4 text-sm text-gray-300" aria-live="polite">
          {filtersActive
            ? `${visibleItems.length} de ${items.length} títulos desta página após os filtros`
            : totalResults !== undefined
              ? `${totalResults.toLocaleString('pt-BR')} títulos encontrados`
              : `${items.length} títulos nesta página`}
          {totalPages > 1 ? ` • página ${page} de ${totalPages}` : ''}
          {filtersActive ? ' • década/nota/ordenação valem nesta página' : ''}
        </p>
      )}

      {hasError && (
        <p className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          Não foi possível atualizar o catálogo agora. Exibindo títulos disponíveis localmente.
        </p>
      )}

      {loading ? (
        <SkeletonGrid label={`Carregando ${title}`} />
      ) : (
        <>
          {visibleItems.length === 0 && (
            <p className="mb-6 text-sm text-gray-300">
              Nenhum título desta página passa nos filtros escolhidos. Limpe os filtros ou avance de página.
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {visibleItems.map((item) => (
              <MediaCard item={item} key={`${item.media_type ?? 'movie'}-${item.id}`} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Paginação">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className={`flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${btnHover}`}
              >
                <ChevronLeft size={16} />
                Anterior
              </button>

              <div className="flex items-center gap-1">
                {getPageNumbers().map((pageNum, index) =>
                  pageNum === '...' ? (
                    <span key={`ellipsis-${index}`} className="px-2 text-gray-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={pageNum}
                      onClick={() => goToPage(pageNum)}
                      className={`min-w-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        pageNum === page
                          ? btnActive
                          : `border border-white/10 ${btnHover}`
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}
              </div>

              <button
                onClick={() => goToPage(page + 1)}
                disabled={page === totalPages}
                className={`flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${btnHover}`}
              >
                Próxima
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
