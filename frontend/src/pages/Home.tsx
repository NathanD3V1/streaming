import { ArrowRight, Clapperboard, Sparkles, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import MediaCard from '../components/MediaCard';
import MediaRail from '../components/MediaRail';
import { fallbackReleases, getCatalog, prefetchCatalog, type MediaItem } from '../lib/tmdb';
import {
  getWatchHistory,
  historyToMediaItem,
  removeFromHistory,
  getProgressPercent,
  type WatchHistoryEntry,
} from '../lib/watchHistory';
import {
  clearRecentlyViewed,
  getRecentlyViewed,
  recentlyViewedToMediaItem,
  removeRecentlyViewed,
  RECENTLY_VIEWED_EVENT,
  type RecentlyViewedEntry,
} from '../lib/recentlyViewed';
import {
  getWatchlist,
  removeFromWatchlist,
  WATCHLIST_EVENT,
  watchlistToMediaItem,
  type WatchlistEntry,
} from '../lib/watchlist';

interface GenreSection {
  id: number;
  name: string;
  items: MediaItem[];
  accent: 'gold';
  link: string;
}

const HOME_GENRES = [
  { id: 28, name: 'Ação', accent: 'gold' as const },
  { id: 35, name: 'Comédia', accent: 'gold' as const },
  { id: 12, name: 'Aventura', accent: 'gold' as const },
  { id: 27, name: 'Terror', accent: 'gold' as const },
  { id: 53, name: 'Suspense', accent: 'gold' as const },
  { id: 878, name: 'Ficção Científica', accent: 'gold' as const },
  { id: 18, name: 'Drama', accent: 'gold' as const },
  { id: 16, name: 'Animação', accent: 'gold' as const },
];

interface SectionHeadingProps {
  title: string;
  accent?: 'gold';
  href?: string;
  action?: string;
}

function SectionHeading({ title, href, action = 'Ver todos' }: SectionHeadingProps) {
  const accentClass = 'border-amber-400';

  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className={`border-l-4 ${accentClass} pl-3 text-base font-extrabold tracking-tight text-white sm:text-xl`}>
        {title}
      </h2>
      {href && (
        <Link
          to={href}
          className="group flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/5 hover:text-white sm:text-sm"
        >
          {action}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

const EXPLORE_LINKS = [
  {
    to: '/filmes',
    label: 'Filmes',
    description: 'Lançamentos e clássicos',
    Icon: Clapperboard,
    tone: 'from-amber-500/20 to-amber-500/5 border-amber-400/20',
  },
  {
    to: '/series',
    label: 'Séries',
    description: 'Episódios para maratonar',
    Icon: Tv,
    tone: 'from-amber-500/15 to-amber-500/5 border-amber-400/15',
  },
  {
    to: '/animes',
    label: 'Animes',
    description: 'Temporadas e sagas',
    Icon: Sparkles,
    tone: 'from-amber-500/10 to-amber-500/5 border-amber-400/10',
  },
] as const;

const RAIL_CARD_CLASS = 'media-rail-card w-[38vw] min-w-[122px] max-w-[186px] shrink-0 sm:w-[160px] md:w-[178px] lg:w-[190px]';

export default function Home() {
  const [releases, setReleases] = useState<MediaItem[]>([]);
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [topRated, setTopRated] = useState<MediaItem[]>([]);
  const [genreSections, setGenreSections] = useState<GenreSection[]>([]);
  const [activeHero, setActiveHero] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>(() => getWatchHistory());
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() => getWatchlist());
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedEntry[]>(() => getRecentlyViewed());

  useEffect(() => {
    const syncHistory = () => setWatchHistory(getWatchHistory());
    const syncList = () => setWatchlist(getWatchlist());
    const syncRecent = () => setRecentlyViewed(getRecentlyViewed());
    const onFocus = () => {
      syncHistory();
      syncList();
      syncRecent();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener(WATCHLIST_EVENT, syncList);
    window.addEventListener(RECENTLY_VIEWED_EVENT, syncRecent);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(WATCHLIST_EVENT, syncList);
      window.removeEventListener(RECENTLY_VIEWED_EVENT, syncRecent);
    };
  }, []);

  const handleRemoveFromHistory = (entry: WatchHistoryEntry) => {
    removeFromHistory(entry.id, entry.type, entry.season, entry.episode);
    setWatchHistory(getWatchHistory());
  };

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getCatalog('now-playing', controller.signal),
      getCatalog('trending/week', controller.signal),
      getCatalog('top-rated', controller.signal),
    ])
      .then(([nowPlaying, trend, top]) => {
        setReleases(nowPlaying.slice(0, 14));
        setTrending(trend.slice(0, 14));
        setTopRated(top.slice(0, 12));
        setActiveHero(0);

        prefetchCatalog('popular-tv');
        prefetchCatalog('discover/tv?with_genres=16');
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== 'AbortError') {
          setHasError(true);
          // Fallback só em caso de erro, acompanhado do aviso acima.
          setReleases(fallbackReleases);
          setTrending(fallbackReleases);
        }
      })
      .finally(() => setIsLoading(false));

    Promise.allSettled(
      HOME_GENRES.map((genre) =>
        getCatalog(`genre/${genre.id}`, controller.signal).then((items) => ({
          id: genre.id,
          name: genre.name,
          items: items.slice(0, 12),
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

  // Evita repetir o mesmo título em várias fileiras da home.
  const seenOnHome = new Set<string>();
  const dedupeRail = (items: MediaItem[]) =>
    items.filter((item) => {
      const key = `${item.media_type ?? 'movie'}-${item.id}`;
      if (seenOnHome.has(key)) return false;
      seenOnHome.add(key);
      return true;
    });
  const trendingRail = dedupeRail(trending);
  const releasesRail = dedupeRail(releases);
  const genreRails = genreSections
    .map((section) => ({ ...section, items: dedupeRail(section.items) }))
    .filter((section) => section.items.length >= 4);
  const topRatedRail = dedupeRail(topRated);

  return (
    <div className="home-page pb-10 md:pb-14">
      <HeroCarousel items={releases} activeIndex={activeHero} onSelect={setActiveHero} />

      <div className="home-content app-container relative z-10 mt-5 space-y-8 sm:mt-8 sm:space-y-11">
        {hasError && (
          <p className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
            O catálogo não pôde ser atualizado agora. Confira os títulos em destaque enquanto tentamos reconectar.
          </p>
        )}

        {isLoading && (
          <div aria-busy="true" aria-label="Carregando catálogo" className="space-y-8 sm:space-y-11">
            {['Em alta agora', 'Lançamentos'].map((label) => (
              <section key={label}>
                <div className="mb-4 h-6 w-44 animate-pulse rounded bg-white/10" />
                <div className="flex gap-3 overflow-hidden py-2 sm:gap-4">
                  {Array.from({ length: 7 }, (_, index) => (
                    <div
                      key={index}
                      className={`${RAIL_CARD_CLASS} aspect-[2/3] animate-pulse rounded-xl bg-white/10`}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Minha Lista (Salvos para ver depois) */}
        {watchlist.length > 0 && (
          <section>
            <SectionHeading title="Minha lista" href="/salvos" action="Gerenciar" />
            <MediaRail label="Minha lista">
              {watchlist.slice(0, 12).map((entry) => (
                <div key={`saved-${entry.type}-${entry.id}`} className={`group relative ${RAIL_CARD_CLASS}`}>
                  <MediaCard item={watchlistToMediaItem(entry)} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeFromWatchlist(entry.id, entry.type);
                    }}
                    className="absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-gray-300 opacity-100 transition-opacity hover:bg-red-500/90 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                    title="Remover da Minha Lista"
                    aria-label={`Remover ${entry.title} da Minha Lista`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </MediaRail>
          </section>
        )}

        {/* Continue explorando: títulos abertos recentemente nos detalhes.
            É histórico de navegação local, não progresso de reprodução. */}
        {recentlyViewed.length > 0 && (
          <section>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="border-l-4 border-amber-400 pl-3 text-base font-extrabold tracking-tight text-white sm:text-xl">
                Continue explorando
              </h2>
              <button
                type="button"
                onClick={() => clearRecentlyViewed()}
                className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/5 hover:text-white sm:text-sm"
              >
                Limpar
              </button>
            </div>
            <MediaRail label="Continue explorando">
              {recentlyViewed.slice(0, 12).map((entry) => (
                <div key={`recent-${entry.type}-${entry.id}`} className={`group relative ${RAIL_CARD_CLASS}`}>
                  <MediaCard item={recentlyViewedToMediaItem(entry)} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeRecentlyViewed(entry.id, entry.type);
                    }}
                    className="absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-gray-300 opacity-100 transition-opacity hover:bg-black hover:text-white sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                    title="Remover dos vistos recentemente"
                    aria-label={`Remover ${entry.title} dos vistos recentemente`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </MediaRail>
          </section>
        )}

        {/* Continuar Assistindo */}
        {watchHistory.length > 0 && (
          <section>
            <SectionHeading title="Continuar assistindo" />
            <MediaRail label="Continuar assistindo">
              {watchHistory.slice(0, 10).map((entry) => {
                const progress = getProgressPercent(entry);
                const mediaItem = historyToMediaItem(entry);
                return (
                  <div
                    key={`history-${entry.type}-${entry.id}-${entry.season ?? 0}-${entry.episode ?? 0}`}
                    className={`group relative ${RAIL_CARD_CLASS}`}
                  >
                    <MediaCard item={mediaItem} />
                    {progress !== null && (
                      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 overflow-hidden rounded-b-xl bg-white/20">
                        <div className="h-full bg-amber-400 transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    )}
                    {entry.season != null && entry.episode != null && (
                      <span className="pointer-events-none absolute right-2 top-8 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white sm:top-10">
                        S{String(entry.season).padStart(2, '0')}E{String(entry.episode).padStart(2, '0')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemoveFromHistory(entry);
                      }}
                      className="absolute right-2 bottom-12 flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-gray-300 opacity-100 transition-opacity hover:bg-black hover:text-white sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                      title="Remover do histórico"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                );
              })}
            </MediaRail>
          </section>
        )}

        {/* Em Alta Agora */}
        {!isLoading && (
        <section>
          <SectionHeading title="Em alta agora" href="/em-alta" />
          <MediaRail label="Em alta agora">
            {trendingRail.map((item, idx) => (
              <div key={`${item.media_type ?? 'movie'}-${item.id}`} className={`relative ${RAIL_CARD_CLASS}`}>
                <MediaCard item={item} />
                {idx < 10 && (
                  <span className="pointer-events-none absolute right-2 top-2 rounded-md border border-amber-400/40 bg-black/80 px-1.5 py-0.5 text-[10px] font-black text-amber-300 sm:right-2.5 sm:top-2.5 sm:text-[11px]">
                    #{idx + 1}
                  </span>
                )}
              </div>
            ))}
          </MediaRail>
        </section>
        )}

        {/* Lançamentos */}
        {!isLoading && (
        <section>
          <SectionHeading title="Lançamentos" href="/filmes" />
          <MediaRail label="Lançamentos">
            {releasesRail.map((item) => (
              <MediaCard key={item.id} item={item} className={RAIL_CARD_CLASS} />
            ))}
          </MediaRail>
        </section>
        )}

        {/* Acesso rápido por categoria */}
        <section aria-labelledby="explore-heading">
          <div className="mb-2.5">
            <h2 id="explore-heading" className="text-base font-extrabold tracking-tight text-white sm:text-xl">
              Categorias
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {EXPLORE_LINKS.map(({ to, label, description, Icon, tone }) => (
              <Link
                key={to}
                to={to}
                className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br ${tone} p-3 transition-transform duration-150 hover:-translate-y-0.5 sm:p-5`}
              >
                <Icon className="mb-2 h-5 w-5 text-white sm:mb-4 sm:h-6 sm:w-6" aria-hidden="true" />
                <p className="text-xs font-bold text-white sm:text-lg">{label}</p>
                <p className="mt-0.5 hidden text-xs text-gray-300 sm:block">{description}</p>
                <ArrowRight className="absolute bottom-4 right-4 hidden h-4 w-4 text-white/60 transition-transform group-hover:translate-x-1 sm:block" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* Trilhos por Gênero */}
        {genreRails.map((section) => (
          <section key={section.id}>
            <SectionHeading title={section.name} accent={section.accent} href={section.link} />
            <MediaRail label={section.name}>
              {section.items.map((item) => (
                <MediaCard key={item.id} item={item} className={RAIL_CARD_CLASS} />
              ))}
            </MediaRail>
          </section>
        ))}

        {/* Mais Bem Avaliados */}
        {topRatedRail.length > 0 && (
          <section>
            <SectionHeading title="Mais bem avaliados" href="/top-rated" />
            <MediaRail label="Mais bem avaliados">
              {topRatedRail.map((item) => (
                <MediaCard key={item.id} item={item} className={RAIL_CARD_CLASS} />
              ))}
            </MediaRail>
          </section>
        )}
      </div>
    </div>
  );
}
