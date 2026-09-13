import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import MediaCard from '../components/MediaCard';
import { fallbackReleases, getCatalogPaginated, type MediaItem } from '../lib/tmdb';

interface CatalogProps {
  title: string;
  endpoint: string;
  accent?: 'purple' | 'blue';
}

export default function Catalog({ title, endpoint, accent = 'purple' }: CatalogProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [endpoint]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setHasError(false);

    getCatalogPaginated(endpoint, page, controller.signal)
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
  }, [endpoint, page]);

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
    <section className="container mx-auto min-h-screen px-4 pb-20 pt-28">
      <h1 className={`mb-8 border-l-4 pl-3 text-3xl font-black ${accentColor}`}>
        {title}
      </h1>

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
            <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Paginação">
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
