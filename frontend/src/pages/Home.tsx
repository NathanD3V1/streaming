import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import MediaCard from '../components/MediaCard';
import { fallbackReleases, getCatalog, type MediaItem } from '../lib/tmdb';

export default function Home() {
  const [releases, setReleases] = useState<MediaItem[]>(fallbackReleases);
  const [trending, setTrending] = useState<MediaItem[]>(fallbackReleases);
  const [activeHero, setActiveHero] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getCatalog('now-playing', controller.signal), getCatalog('trending/week', controller.signal)])
      .then(([nowPlaying, trend]) => {
        setReleases(nowPlaying.slice(0, 12));
        setTrending(trend.slice(0, 12));
        setActiveHero(0);
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') setHasError(true);
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="pb-20">
      <HeroCarousel items={releases} activeIndex={activeHero} onSelect={setActiveHero} />
      
      <div className="container mx-auto px-4 mt-8 space-y-12">
        {hasError && <p className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">O catálogo não pôde ser atualizado agora. Confira os títulos em destaque enquanto tentamos reconectar.</p>}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold border-l-4 border-neon-purple pl-3">Lançamentos</h2>
            <Link to="/filmes" className="text-sm font-semibold text-gray-400 transition-colors hover:text-white">Ver todos</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {releases.slice(0, 6).map(item => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold border-l-4 border-neon-blue pl-3">Em Alta</h2>
            <Link to="/em-alta" className="text-sm font-semibold text-gray-400 transition-colors hover:text-white">Ver todos</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {trending.slice(0, 6).map(item => (
              <MediaCard key={`${item.media_type ?? 'movie'}-${item.id}`} item={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
