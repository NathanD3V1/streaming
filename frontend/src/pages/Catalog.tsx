import { useEffect, useState } from 'react';
import MediaCard from '../components/MediaCard';
import { fallbackReleases, getCatalog, type MediaItem } from '../lib/tmdb';

interface CatalogProps {
  title: string;
  endpoint: string;
  accent?: 'purple' | 'blue';
}

export default function Catalog({ title, endpoint, accent = 'purple' }: CatalogProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setHasError(false);

    getCatalog(endpoint, controller.signal)
      .then(setItems)
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setItems(fallbackReleases);
          setHasError(true);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [endpoint]);

  return (
    <section className="container mx-auto min-h-screen px-4 pb-20 pt-28">
      <h1 className={`mb-8 border-l-4 pl-3 text-3xl font-black ${accent === 'blue' ? 'border-neon-blue' : 'border-neon-purple'}`}>
        {title}
      </h1>

      {hasError && (
        <p className="mb-6 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          Não foi possível atualizar o catálogo agora. Exibindo títulos disponíveis localmente.
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }, (_, index) => <div className="aspect-[2/3] animate-pulse rounded-xl bg-white/10" key={index} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => <MediaCard item={item} key={`${item.media_type ?? 'movie'}-${item.id}`} />)}
        </div>
      )}
    </section>
  );
}
