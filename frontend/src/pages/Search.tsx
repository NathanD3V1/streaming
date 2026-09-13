import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import { getCatalog, type MediaItem } from '../lib/tmdb';

export default function Search() {
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!query) {
      setItems([]);
      return;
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

  return (
    <section className="container mx-auto min-h-screen px-4 pb-20 pt-28">
      <h1 className="mb-2 text-3xl font-black">Buscar</h1>
      <p className="mb-8 text-gray-400">{query ? `Resultados para “${query}”` : 'Digite um título na busca para encontrar filmes e séries.'}</p>

      {hasError && <p className="rounded-lg bg-red-500/10 px-4 py-3 text-red-200">A busca não está disponível agora. Tente novamente em instantes.</p>}
      {loading && <p className="text-gray-400">Procurando títulos...</p>}
      {!loading && query && !hasError && items.length === 0 && <p className="text-gray-400">Nenhum título encontrado.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => <MediaCard item={item} key={`${item.media_type ?? 'movie'}-${item.id}`} />)}
      </div>
    </section>
  );
}
