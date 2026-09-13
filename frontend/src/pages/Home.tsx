import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import MediaCard from '../components/MediaCard';
import { fallbackReleases, getCatalog, type MediaItem } from '../lib/tmdb';
import { getWatchHistory, historyToMediaItem, removeFromHistory, getProgressPercent, type WatchHistoryEntry } from '../lib/watchHistory';

interface GenreSection {
  id: number;
  name: string;
  items: MediaItem[];
  accent: 'purple' | 'blue';
  link: string;
}

const HOME_GENRES = [
  { id: 28, name: 'Ação', accent: 'purple' as const },
  { id: 35, name: 'Comédia', accent: 'blue' as const },
  { id: 12, name: 'Aventura', accent: 'purple' as const },
  { id: 27, name: 'Terror', accent: 'blue' as const },
  { id: 53, name: 'Suspense', accent: 'purple' as const },
  { id: 878, name: 'Ficção Científica', accent: 'blue' as const },
  { id: 18, name: 'Drama', accent: 'purple' as const },
  { id: 16, name: 'Animação', accent: 'blue' as const },
];

export default function Home() {
  const [releases, setReleases] = useState<MediaItem[]>(fallbackReleases);
  const [trending, setTrending] = useState<MediaItem[]>(fallbackReleases);
  const [topRated, setTopRated] = useState<MediaItem[]>([]);
  const [genreSections, setGenreSections] = useState<GenreSection[]>([]);
  const [activeHero, setActiveHero] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>([]);

  // Carrega histórico e atualiza quando a janela ganha foco (volta do Player)
  useEffect(() => {
    setWatchHistory(getWatchHistory());
    const onFocus = () => setWatchHistory(getWatchHistory());
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const handleRemoveFromHistory = (entry: WatchHistoryEntry) => {
    removeFromHistory(entry.id, entry.type, entry.season, entry.episode);
    setWatchHistory(getWatchHistory());
  };

  useEffect(() => {
    const controller = new AbortController();

    // Fetch main sections
    Promise.all([
      getCatalog('now-playing', controller.signal),
      getCatalog('trending/week', controller.signal),
      getCatalog('top-rated', controller.signal),
    ])
      .then(([nowPlaying, trend, top]) => {
        setReleases(nowPlaying.slice(0, 12));
        setTrending(trend.slice(0, 12));
        setTopRated(top.slice(0, 6));
        setActiveHero(0);
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') setHasError(true);
      });

    // Fetch genre sections in parallel
    Promise.allSettled(
      HOME_GENRES.map((genre) =>
        getCatalog(`genre/${genre.id}`, controller.signal).then((items) => ({
          id: genre.id,
          name: genre.name,
          items: items.slice(0, 6),
          accent: genre.accent,
          link: `/genero/${genre.id}`,
        }))
      )
    ).then((results) => {
      const sections = results
        .filter((r): r is PromiseFulfilledResult<GenreSection> => r.status === 'fulfilled')
        .map((r) => r.value)
        .filter((s) => s.items.length > 0);
      setGenreSections(sections);
    });

    return () => controller.abort();
  }, []);

  const accentBorder = (accent: 'purple' | 'blue') =>
    accent === 'blue' ? 'border-neon-blue' : 'border-neon-purple';

  return (
    <div className="pb-20">
      <HeroCarousel items={releases} activeIndex={activeHero} onSelect={setActiveHero} />

      <div className="container mx-auto px-4 mt-8 space-y-12">
        {hasError && (
          <p className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
            O catálogo não pôde ser atualizado agora. Confira os títulos em destaque enquanto tentamos reconectar.
          </p>
        )}

        {/* Continuar Assistindo */}
        {watchHistory.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold border-l-4 border-neon-blue pl-3">Continuar Assistindo</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {watchHistory.slice(0, 6).map((entry) => {
                const progress = getProgressPercent(entry);
                const mediaItem = historyToMediaItem(entry);
                return (
                  <div key={`history-${entry.type}-${entry.id}-${entry.season ?? 0}-${entry.episode ?? 0}`} className="relative">
                    <MediaCard item={mediaItem} />
                    {/* Barra de progresso */}
                    {progress !== null && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 rounded-b-xl overflow-hidden">
                        <div
                          className="h-full bg-neon-blue transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    )}
                    {/* Episódio label para séries */}
                    {entry.season != null && entry.episode != null && (
                      <span className="absolute right-2 top-10 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        S{String(entry.season).padStart(2, '0')}E{String(entry.episode).padStart(2, '0')}
                      </span>
                    )}
                    {/* Botão remover */}
                    <button
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemoveFromHistory(entry); }}
                      className="absolute right-2 bottom-12 rounded-full bg-black/60 p-1 text-gray-400 opacity-0 transition-opacity hover:bg-black/80 hover:text-white group-hover:opacity-100 [div:hover>&]:opacity-100"
                      title="Remover do histórico"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Lançamentos */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold border-l-4 border-neon-purple pl-3">Lançamentos</h2>
            <Link to="/filmes" className="text-sm font-semibold text-gray-400 transition-colors hover:text-white">Ver todos</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {releases.slice(0, 6).map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Em Alta */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold border-l-4 border-neon-blue pl-3">Em Alta</h2>
            <Link to="/em-alta" className="text-sm font-semibold text-gray-400 transition-colors hover:text-white">Ver todos</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {trending.slice(0, 6).map((item) => (
              <MediaCard key={`${item.media_type ?? 'movie'}-${item.id}`} item={item} />
            ))}
          </div>
        </section>

        {/* Genre Sections */}
        {genreSections.map((section) => (
          <section key={section.id}>
            <div className="flex items-center justify-between mb-6">
              <h2 className={`text-2xl font-bold border-l-4 ${accentBorder(section.accent)} pl-3`}>
                {section.name}
              </h2>
              <Link
                to={section.link}
                className="text-sm font-semibold text-gray-400 transition-colors hover:text-white"
              >
                Ver todos
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {section.items.map((item) => (
                <MediaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        ))}

        {/* Mais Bem Avaliados */}
        {topRated.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold border-l-4 border-neon-blue pl-3">Mais Bem Avaliados</h2>
              <Link to="/top-rated" className="text-sm font-semibold text-gray-400 transition-colors hover:text-white">Ver todos</Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {topRated.map((item) => (
                <MediaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
