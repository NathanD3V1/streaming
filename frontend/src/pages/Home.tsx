import { ArrowRight, Clapperboard, Sparkles, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import MediaCard from '../components/MediaCard';
import ChristmasSection from '../components/ChristmasSection';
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

interface SectionHeadingProps {
  title: string;
  accent: 'purple' | 'blue';
  href?: string;
  action?: string;
}

function SectionHeading({ title, accent, href, action = 'Ver todos' }: SectionHeadingProps) {
  const accentClass = accent === 'blue' ? 'border-neon-blue' : 'border-neon-purple';

  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <h2 className={`border-l-4 ${accentClass} pl-3 text-xl font-bold text-white sm:text-2xl`}>{title}</h2>
      {href && (
        <Link to={href} className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-gray-400 transition-colors hover:text-white">
          {action} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

const EXPLORE_LINKS = [
  { to: '/filmes', label: 'Filmes', description: 'Escolha seu próximo filme', Icon: Clapperboard, tone: 'from-neon-purple/25 to-neon-purple/5' },
  { to: '/series', label: 'Séries', description: 'Histórias para maratonar', Icon: Tv, tone: 'from-neon-blue/25 to-neon-blue/5' },
  { to: '/animes', label: 'Animes', description: 'Universos sem limite', Icon: Sparkles, tone: 'from-pink-500/25 to-pink-500/5' },
] as const;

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

  return (
    <div className="pb-20">
      <HeroCarousel items={releases} activeIndex={activeHero} onSelect={setActiveHero} />

      <div className="container mx-auto mt-8 space-y-14 px-4">
        {hasError && (
          <p className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
            O catálogo não pôde ser atualizado agora. Confira os títulos em destaque enquanto tentamos reconectar.
          </p>
        )}

        {/* Continuar Assistindo */}
        {watchHistory.length > 0 && (
          <section>
            <SectionHeading title="Continuar assistindo" accent="blue" />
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

        <section aria-labelledby="explore-heading">
          <div className="mb-5">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-neon-blue">Encontre algo novo</p>
            <h2 id="explore-heading" className="text-2xl font-black text-white sm:text-3xl">Explore do seu jeito</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {EXPLORE_LINKS.map(({ to, label, description, Icon, tone }) => (
              <Link
                key={to}
                to={to}
                className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${tone} p-5 transition-transform duration-300 hover:-translate-y-1 hover:border-white/25`}
              >
                <Icon className="mb-7 h-6 w-6 text-white" aria-hidden="true" />
                <p className="text-lg font-bold text-white">{label}</p>
                <p className="mt-1 text-sm text-gray-400">{description}</p>
                <ArrowRight className="absolute bottom-5 right-5 h-5 w-5 text-white/60 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* Em Alta */}
        <section>
          <SectionHeading title="Em alta agora" accent="blue" href="/em-alta" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {trending.slice(0, 6).map((item) => (
              <MediaCard key={`${item.media_type ?? 'movie'}-${item.id}`} item={item} />
            ))}
          </div>
        </section>

        {/* Lançamentos */}
        <section>
          <SectionHeading title="Lançamentos" accent="purple" href="/filmes" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {releases.slice(0, 6).map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Especial de Natal */}
        <ChristmasSection />

        {/* Genre Sections */}
        {genreSections.length > 0 && (
          <section className="space-y-10 rounded-3xl border border-white/5 bg-white/[0.02] p-4 sm:p-6">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-neon-purple">Para cada clima</p>
              <h2 className="text-2xl font-black text-white sm:text-3xl">Explore por gênero</h2>
            </div>
            {genreSections.map((section) => (
              <div key={section.id}>
                <SectionHeading title={section.name} accent={section.accent} href={section.link} />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {section.items.map((item) => (
                    <MediaCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Mais Bem Avaliados */}
        {topRated.length > 0 && (
          <section>
            <SectionHeading title="Mais bem avaliados" accent="blue" href="/top-rated" />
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
