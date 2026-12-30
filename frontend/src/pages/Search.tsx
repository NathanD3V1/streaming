import { Search as SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import { getCatalog, type MediaItem } from '../lib/tmdb';

export default function Search() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const [inputValue, setInputValue] = useState(query);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setInputValue(query);
  }, [query]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      navigate(`/buscar?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <section className="mx-auto min-h-screen max-w-7xl px-4 pb-28 pt-24 sm:px-6">
      <h1 className="mb-4 text-3xl font-black text-white">Buscar</h1>

      <form onSubmit={handleSubmit} className="mb-6 flex max-w-xl gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Digite o nome do filme, série ou anime..."
            aria-label="Buscar títulos"
            className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-400 focus:border-amber-400"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-amber-300"
        >
          Buscar
        </button>
      </form>

      <p className="mb-6 text-sm text-gray-400">
        {query ? `Resultados para “${query}”` : 'Procure por filmes, séries ou animes do catálogo.'}
      </p>

      {hasError && (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-200">
          A busca não está disponível agora. Tente novamente em instantes.
        </p>
      )}
      {loading && <p className="text-sm text-gray-400">Procurando títulos...</p>}
      {!loading && query && !hasError && items.length === 0 && (
        <p className="text-sm text-gray-400">Nenhum título encontrado.</p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((item) => (
          <MediaCard item={item} key={`${item.media_type ?? 'movie'}-${item.id}`} />
        ))}
      </div>
    </section>
  );
}
