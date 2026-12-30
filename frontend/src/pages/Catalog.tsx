import { Clapperboard, ChevronLeft, ChevronRight, Flame, SlidersHorizontal, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import MediaCard from '../components/MediaCard';
import { fallbackReleases, getCatalogPaginated, type MediaItem } from '../lib/tmdb';

interface CatalogProps {
  title: string;
  endpoint: string;
  accent?: 'purple' | 'blue';
  filterMode?: 'movie' | 'tv' | 'trending';
}

const CATALOG_FILTERS = {
  movie: [
    { id: 'all', label: 'Todos os Filmes' },
    { id: '28', label: 'Ação' },
    { id: '12', label: 'Aventura' },
    { id: '35', label: 'Comédia' },
    { id: '27', label: 'Terror' },
    { id: '878', label: 'Ficção Científica' },
    { id: '10749', label: 'Romance' },
  ],
  tv: [
    { id: 'all', label: 'Todas as Séries' },
    { id: '10759', label: 'Ação & Aventura' },
    { id: '35', label: 'Comédia' },
    { id: '18', label: 'Drama' },
    { id: '80', label: 'Crime' },
    { id: '9648', label: 'Mistério' },
    { id: '10765', label: 'Sci-Fi & Fantasia' },
  ],
  trending: [
    { id: 'all', label: 'Tudo em Alta' },
    { id: '28', label: 'Ação' },
    { id: '35', label: 'Comédia' },
    { id: '18', label: 'Drama' },
    { id: '27', label: 'Terror' },
    { id: '53', label: 'Suspense' },
    { id: '16', label: 'Animação' },
  ],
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

export default function Catalog({ title, endpoint, accent = 'purple', filterMode }: CatalogProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeGenre, setActiveGenre] = useState('all');

  const details = filterMode ? CATALOG_DETAILS[filterMode] : undefined;
  const filters = filterMode ? CATALOG_FILTERS[filterMode] : [];

  useEffect(() => {
    setPage(1);
  }, [endpoint, activeGenre]);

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

  const accentColor = accent === 'blue' ? 'border-neon-blue' : 'border-neon-purple';
  const btnActive = accent === 'blue'
    ? 'bg-neon-blue text-black font-bold'
    : 'bg-neon-purple text-white font-bold';
  const btnHover = accent === 'blue'
    ? 'hover:bg-neon-blue/20 hover:text-neon-blue'
    : 'hover:bg-neon-purple/20 hover:text-neon-purple';

  return (
    <section className="mx-auto min-h-screen max-w-7xl px-4 pb-28 pt-24 sm:px-6">
      {details ? (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accent === 'blue' ? 'bg-neon-blue/15 text-neon-blue' : 'bg-neon-purple/15 text-neon-purple'}`}>
                <details.Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className={`border-l-4 pl-3 text-3xl font-black text-white ${accentColor}`}>{title}</h1>
                <p className="mt-1 pl-3 text-sm text-gray-400">{details.description}</p>
              </div>
            </div>
            <div className={`flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${accent === 'blue' ? 'border-neon-blue/30 bg-neon-blue/10 text-neon-blue' : 'border-neon-purple/30 bg-neon-purple/10 text-neon-purple'}`}>
              <SlidersHorizontal size={14} aria-hidden="true" />
              {details.badge}
            </div>
          </div>

          <div className="mb-8 flex flex-wrap gap-2" aria-label={`Filtrar ${title}`}>
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveGenre(filter.id)}
                aria-pressed={activeGenre === filter.id}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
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

      {hasError && (
        <p className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          Não foi possível atualizar o catálogo agora. Exibindo títulos disponíveis localmente.
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 18 }, (_, index) => (
            <div className="aspect-[2/3] animate-pulse rounded-xl bg-white/10" key={index} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {items.map((item) => (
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
                    <span key={`ellipsis-${index}`} className="px-2 text-gray-500">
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
