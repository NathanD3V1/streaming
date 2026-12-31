import { ChevronLeft, ChevronRight, Flame, Sparkles } from 'lucide-react';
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
import { getCatalogPaginated, type MediaItem } from '../lib/tmdb';

/* ───────────────────────────────────────────
 * Página de Animes – catálogo dedicado
 * Exibe animes populares e recomendados (TV da TMDB com origem JP e gênero de animação).
 * ─────────────────────────────────────────── */

const fallbackAnimes: MediaItem[] = [
  {
    id: 1429,
    name: 'Attack on Titan (Shingeki no Kyojin)',
    poster_path: '/hTP1DtL0QT5qONVPFL79DLbyiNG.jpg',
    first_air_date: '2013-04-07',
    media_type: 'tv',
  },
  {
    id: 85937,
    name: 'Demon Slayer: Kimetsu no Yaiba',
    poster_path: '/xUfRZu2mi8jH6SzQEJGP6tjBuYj.jpg',
    first_air_date: '2019-04-06',
    media_type: 'tv',
  },
  {
    id: 95479,
    name: 'Jujutsu Kaisen',
    poster_path: null,
    first_air_date: '2020-10-03',
    media_type: 'tv',
  },
  {
    id: 37854,
    name: 'One Piece',
    poster_path: '/fcXdJlbSdUEeMSJFsXKsznGwwok.jpg',
    first_air_date: '1999-10-20',
    media_type: 'tv',
  },
  {
    id: 46260,
    name: 'Naruto Shippuden',
    poster_path: '/zAYRe2bJxpWTVrwwmBc006nmVSC.jpg',
    first_air_date: '2007-02-15',
    media_type: 'tv',
  },
  {
    id: 1399,
    name: 'Death Note',
    poster_path: '/iigTJJskR1PcjjPLiMuA7V0tBqm.jpg',
    first_air_date: '2006-10-04',
    media_type: 'tv',
  },
];

const ANIME_GENRES = [
  { id: 'all', label: 'Todos os Animes' },
  { id: '10759', label: 'Ação & Aventura' },
  { id: '10765', label: 'Sci-Fi & Fantasia' },
  { id: '35', label: 'Comédia' },
  { id: '18', label: 'Drama' },
  { id: '9648', label: 'Mistério' },
  { id: '10749', label: 'Romance' },
];

export default function Animes() {
  const [items, setItems] = useState<MediaItem[]>(fallbackAnimes);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('pagina')) || 1);
  const activeGenre = searchParams.get('genero') ?? 'all';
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

  const visibleItems = useMemo(
    () => applyCatalogFilters(items, catalogFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, catalogFilters.decade, catalogFilters.minRating, catalogFilters.sort],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setHasError(false);

    const genreQuery = activeGenre === 'all' ? '' : `genres=16,${activeGenre}`;
    const endpoint = genreQuery ? `anime?${genreQuery}` : 'anime';

    getCatalogPaginated(endpoint, page, controller.signal)
      .then((result) => {
        if (result.items && result.items.length > 0) {
          const animeItems = result.items.map((item) => ({ ...item, media_type: 'tv' as const }));
          setItems(animeItems);
          setTotalPages(result.totalPages);
        } else {
          setItems(fallbackAnimes);
          setTotalPages(1);
        }
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setItems(fallbackAnimes);
          setTotalPages(1);
          setHasError(true);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [activeGenre, page]);

  const goToPage = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  return (
    <section className="app-container min-h-screen pb-14 pt-24">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="border-l-4 border-amber-400 pl-3 text-3xl font-black text-white">
              Animes
            </h1>
            <p className="mt-1 pl-3 text-sm text-gray-300">
              Os melhores animes clássicos, lançamentos e séries mais recomendadas do Japão.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
          <Flame size={14} className="text-amber-300" />
          Em Alta no Japão
        </div>
      </div>

      {/* Genre filter pills */}
      <div className="mb-8 flex flex-wrap gap-2">
        {ANIME_GENRES.map((genre) => (
          <button
            key={genre.id}
            onClick={() => setActiveGenre(genre.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              activeGenre === genre.id
                ? 'bg-amber-400 text-black font-bold shadow-lg shadow-amber-500/30'
                : 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {genre.label}
          </button>
        ))}
      </div>

      <CatalogFilters filters={catalogFilters} onChange={setCatalogFilters} />

      {!loading && items.length > 0 && (
        <p className="mb-4 text-sm text-gray-300" aria-live="polite">
          {filtersActive
            ? `${visibleItems.length} de ${items.length} animes desta página após os filtros • década/nota/ordenação valem nesta página`
            : `${items.length} animes nesta página`}
          {totalPages > 1 ? ` • página ${page} de ${totalPages}` : ''}
        </p>
      )}

      {hasError && (
        <p className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          Não foi possível sincronizar o catálogo online no momento. Exibindo os animes mais recomendados.
        </p>
      )}

      {loading ? (
        <SkeletonGrid label="Carregando animes" />
      ) : (
        <>
          {visibleItems.length === 0 && (
            <p className="mb-6 text-sm text-gray-300">
              Nenhum anime desta página passa nos filtros escolhidos. Limpe os filtros ou avance de página.
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {visibleItems.map((item) => (
              <MediaCard item={item} key={`anime-${item.id}`} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Paginação">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 hover:bg-amber-400/20 hover:text-amber-300"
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
                          ? 'bg-amber-400 text-black font-bold'
                          : 'border border-white/10 hover:bg-amber-400/20 hover:text-amber-300'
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
                className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 hover:bg-amber-400/20 hover:text-amber-300"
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
