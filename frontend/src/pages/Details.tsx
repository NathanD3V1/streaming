import { ArrowLeft, Bookmark, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Play, Share2, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getBrazilianCertification, getCatalog, getDetails, getMediaType, getTitle, getYear, imageUrl, type Episode, type MediaItem, type Season } from '../lib/tmdb';
import MediaCard from '../components/MediaCard';
import MediaRail from '../components/MediaRail';
import { apiUrl } from '../lib/api';
import { recordRecentlyViewed } from '../lib/recentlyViewed';
import { showToast } from '../lib/toast';
import { isInWatchlist, toggleWatchlist, WATCHLIST_EVENT } from '../lib/watchlist';

export default function Details() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [season, setSeason] = useState<Season | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [saved, setSaved] = useState(false);
  const [similar, setSimilar] = useState<MediaItem[]>([]);
  const [shareFeedback, setShareFeedback] = useState('');
  const castRailRef = useRef<HTMLDivElement>(null);
  const validType = type === 'tv' ? 'tv' : 'movie';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getDetails(validType, id ?? '', controller.signal)
      .then((data) => {
        setItem(data);
        setSeason(data.seasons?.find((entry) => entry.season_number > 0) ?? null);
        recordRecentlyViewed(data, validType);
      })
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id, validType]);

  useEffect(() => {
    if (!item) return;
    const sync = () => setSaved(isInWatchlist(item.id, validType));
    sync();
    window.addEventListener(WATCHLIST_EVENT, sync);
    return () => window.removeEventListener(WATCHLIST_EVENT, sync);
  }, [item, validType]);

  // Título e metadados da aba/compartilhamento enquanto está nos detalhes.
  // Sem SSR o preview de link continua genérico para robôs, mas a aba do
  // navegador e o compartilhamento no aparelho mostram o título certo.
  useEffect(() => {
    if (!item) return;
    const previousTitle = document.title;
    const itemTitle = getTitle(item);
    document.title = `${itemTitle} — CNPJOTO`;
    const setMeta = (selector: string, content: string) => {
      const element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) return undefined;
      const previous = element.content;
      element.content = content;
      return () => { element.content = previous; };
    };
    const restores = [
      setMeta('meta[property="og:title"]', `${itemTitle} — CNPJOTO`),
      item.overview ? setMeta('meta[property="og:description"]', item.overview) : undefined,
      item.overview ? setMeta('meta[name="description"]', item.overview) : undefined,
    ];
    return () => {
      document.title = previousTitle;
      restores.forEach((restore) => restore?.());
    };
  }, [item]);

  useEffect(() => {
    const genreId = item?.genres?.[0]?.id;
    if (!item || !genreId) {
      setSimilar([]);
      return;
    }
    const controller = new AbortController();
    getCatalog(`genre/${genreId}`, controller.signal)
      .then((items) => setSimilar(items.filter((entry) => entry.id !== item.id).slice(0, 12)))
      .catch(() => setSimilar([]));
    return () => controller.abort();
  }, [item]);

  useEffect(() => {
    if (!item || validType !== 'tv' || !season) return;
    const controller = new AbortController();
    setEpisodes([]);
    setSelectedEpisode(null);
    fetch(apiUrl(`/api/tmdb/tv/${item.id}/season/${season.season_number}`), { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<{ episodes?: Episode[] }>) : Promise.reject()))
      .then((data) => {
        const nextEpisodes = data.episodes ?? [];
        setEpisodes(nextEpisodes);
        setSelectedEpisode(nextEpisodes[0] ?? null);
      })
      .catch(() => setEpisodes([]));
    return () => controller.abort();
  }, [item, season, validType]);

  if (loading) {
    return (
      <div className="min-h-screen pb-16 pt-24" aria-busy="true" role="status" aria-label="Carregando detalhes">
        <div className="app-container">
          <div className="mb-8 h-8 w-28 animate-pulse rounded-full bg-white/10" />
          <div className="grid gap-6 md:grid-cols-[240px_1fr] md:gap-10">
            <div className="mx-auto aspect-[2/3] w-36 animate-pulse rounded-2xl bg-white/10 sm:w-44 md:mx-0 md:w-full" />
            <div className="space-y-4">
              <div className="h-4 w-20 animate-pulse rounded bg-amber-400/30" />
              <div className="h-12 w-3/4 max-w-xl animate-pulse rounded bg-white/10" />
              <div className="flex gap-2">
                <div className="h-7 w-24 animate-pulse rounded-full bg-white/10" />
                <div className="h-7 w-16 animate-pulse rounded-full bg-white/10" />
                <div className="h-7 w-20 animate-pulse rounded-full bg-white/10" />
              </div>
              <div className="space-y-2 pt-2">
                <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-white/10" />
                <div className="h-4 w-5/6 max-w-2xl animate-pulse rounded bg-white/10" />
                <div className="h-4 w-2/3 max-w-2xl animate-pulse rounded bg-white/10" />
              </div>
              <div className="flex gap-3 pt-4">
                <div className="h-12 w-44 animate-pulse rounded-xl bg-amber-400/30" />
                <div className="h-12 w-36 animate-pulse rounded-xl bg-white/10" />
              </div>
            </div>
          </div>
          <p className="mt-10 text-sm text-gray-300">Carregando detalhes…</p>
        </div>
      </div>
    );
  }
  if (!item) {
    return (
      <div className="app-container min-h-screen pb-16 pt-24">
        <h1 className="text-3xl font-black text-white">Título indisponível</h1>
        <p className="mt-3 text-gray-300">Não foi possível carregar as informações deste título.</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-amber-400 hover:text-white">
          <ArrowLeft size={18} /> Voltar ao início
        </Link>
      </div>
    );
  }

  const title = getTitle(item);
  const isSeries = getMediaType(item) === 'tv';
  const backdrop = imageUrl(item.backdrop_path, 'original');
  const poster = imageUrl(item.poster_path);
  const year = getYear(item);
  const rating = item.vote_average && item.vote_average > 0 ? item.vote_average : undefined;
  const genres = item.genres ?? [];
  const runtime = item.runtime ?? item.episode_run_time?.[0];
  const director = item.credits?.crew?.find((member) => member.job === 'Director')?.name;
  const certification = getBrazilianCertification(item, validType);
  const cast = (item.credits?.cast ?? []).slice(0, 12);
  const episodeRequired = isSeries && !selectedEpisode;

  const playerPath = () => {
    const query = new URLSearchParams();
    if (isSeries && season && selectedEpisode) {
      query.set('season', String(season.season_number));
      query.set('episode', String(selectedEpisode.episode_number));
    }
    return `/player/${validType}/${item.id}?${query}`;
  };

  const scrollCast = (direction: -1 | 1) =>
    castRailRef.current?.scrollBy({ left: direction * 520, behavior: 'smooth' });

  return (
    <div className="relative overflow-hidden pb-12 pt-16 md:pb-14">
      {backdrop && (
        <img
          src={backdrop}
          alt=""
          className="absolute inset-x-0 top-0 h-[58vh] w-full object-cover object-[center_20%] opacity-45 sm:h-[68vh]"
        />
      )}
      <div className="absolute inset-x-0 top-0 h-[58vh] bg-gradient-to-t from-dark-bg via-dark-bg/70 to-black/25 sm:h-[68vh]" />
      <div className="absolute inset-x-0 top-0 hidden h-[68vh] bg-gradient-to-r from-dark-bg/85 via-dark-bg/35 to-transparent lg:block" />

      <section className="app-container relative z-10 pt-6 sm:pt-10">
        <Link
          to={isSeries ? '/series' : '/filmes'}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-gray-200 transition-colors hover:bg-white/10 hover:text-white sm:mb-7 sm:text-sm"
        >
          <ArrowLeft size={16} /> Voltar
        </Link>

        <div className="grid gap-6 md:grid-cols-[230px_minmax(0,1fr)] md:items-start md:gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="mx-auto w-36 overflow-hidden rounded-2xl border border-white/10 bg-card-bg shadow-2xl sm:w-44 md:mx-0 md:w-full">
            {poster ? (
              <img src={poster} alt={`Capa de ${title}`} className="aspect-[2/3] h-full w-full object-cover" />
            ) : (
              <div className="poster-placeholder aspect-[2/3]" />
            )}
          </div>

          <div className="min-w-0 max-w-4xl md:pt-1">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              {isSeries ? 'Série' : 'Filme'}
            </p>
            <h1 className="text-[clamp(1.75rem,5vw,3.5rem)] font-black leading-tight text-white">
              {title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs text-gray-200 sm:gap-3 sm:text-sm">
              {rating !== undefined && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 font-bold text-amber-300">
                  <Star size={15} fill="currentColor" /> {rating.toFixed(1)} / 10
                </span>
              )}
              {certification && (
                <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 font-bold">
                  {certification}
                </span>
              )}
              {year && (
                <span className="flex items-center gap-1.5 text-gray-300">
                  <CalendarDays size={15} /> {year}
                </span>
              )}
              {runtime ? (
                <span className="flex items-center gap-1.5 text-gray-300">
                  <Clock size={15} /> {runtime} min
                </span>
              ) : null}
              {isSeries && item.number_of_seasons ? (
                <span className="text-gray-300">
                  {item.number_of_seasons} {item.number_of_seasons === 1 ? 'temporada' : 'temporadas'}
                </span>
              ) : null}
            </div>

            {(genres.length > 0 || director) && (
              <p className="mt-3 text-sm text-gray-300">
                {genres.length > 0 && <span>{genres.map((genre) => genre.name).join(' • ')}</span>}
                {genres.length > 0 && director && <span> — </span>}
                {director && <span>Direção de {director}</span>}
              </p>
            )}

            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-gray-200 sm:text-base">
              {item.overview || 'A sinopse deste título ainda não está disponível.'}
            </p>

            {/* Ações principais logo no cabeçalho */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={episodeRequired}
                onClick={() => navigate(playerPath())}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 sm:flex-none text-sm font-black text-black shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02] hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play size={18} fill="currentColor" />
                {isSeries && selectedEpisode
                  ? `Assistir S${String(season?.season_number ?? 1).padStart(2, '0')}E${String(selectedEpisode.episode_number).padStart(2, '0')}`
                  : 'Assistir agora'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  const url = window.location.href;
                  try {
                    if (navigator.share) {
                      await navigator.share({ title, url });
                    } else {
                      await navigator.clipboard.writeText(url);
                      setShareFeedback('Link copiado!');
                      showToast('Link copiado para compartilhar');
                    }
                  } catch {
                    setShareFeedback('');
                  }
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20 sm:flex-none"
              >
                <Share2 size={18} />
                {shareFeedback || 'Compartilhar'}
              </button>

              <button
                type="button"
                onClick={() => setSaved(toggleWatchlist(item, validType))}
                aria-pressed={saved}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold transition-colors sm:flex-none ${
                  saved
                    ? 'border-amber-400/50 bg-amber-400/20 text-amber-300'
                    : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {saved ? <Check size={18} /> : <Bookmark size={18} />}
                {saved ? 'Salvo na Minha Lista' : 'Salvar para ver depois'}
              </button>
            </div>
          </div>
        </div>

        {isSeries && (
          <section className="mt-8 rounded-2xl border border-white/10 bg-black/40 p-4 sm:mt-10 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-bold sm:text-xl">Episódios</h2>
              <label className="flex items-center gap-3 text-sm text-gray-300">
                Temporada
                <select
                  value={season?.season_number ?? ''}
                  onChange={(event) =>
                    setSeason(item.seasons?.find((entry) => entry.season_number === Number(event.target.value)) ?? null)
                  }
                  className="rounded-lg border border-white/15 bg-card-bg px-3 py-2 text-white outline-none focus:border-amber-400"
                >
                  {item.seasons
                    ?.filter((entry) => entry.season_number > 0)
                    .map((entry) => (
                      <option key={entry.season_number} value={entry.season_number}>
                        {entry.name || `Temporada ${entry.season_number}`}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {episodes.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedEpisode(entry)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selectedEpisode?.id === entry.id
                      ? 'border-amber-400/70 bg-amber-400/15'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="block text-xs text-gray-300">Episódio {entry.episode_number}</span>
                  <span className="mt-1 block truncate font-semibold text-white">{entry.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {similar.length > 0 && (
          <section className="mt-8 sm:mt-10">
            <h2 className="border-l-4 border-amber-400 pl-3 text-xl font-black sm:text-2xl">
              Você também pode gostar
            </h2>
            <div className="mt-2">
            <MediaRail label="Você também pode gostar">
              {similar.map((entry) => (
                <MediaCard
                  key={`similar-${entry.id}`}
                  item={entry}
                  className="w-[38vw] min-w-[122px] max-w-[186px] shrink-0 sm:w-[160px] md:w-[178px] lg:w-[190px]"
                />
              ))}
            </MediaRail>
            </div>
          </section>
        )}

        {cast.length > 0 && (
          <section className="mt-8 sm:mt-10">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black sm:text-2xl">Elenco principal</h2>
                <p className="mt-1 text-xs text-gray-300 sm:text-sm">Use as setas ou role para ver todo o elenco.</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => scrollCast(-1)}
                  aria-label="Ver atores anteriores"
                  className="rounded-full border border-white/20 p-2 hover:bg-white/10"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCast(1)}
                  aria-label="Ver mais atores"
                  className="rounded-full border border-white/20 p-2 hover:bg-white/10"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div
              ref={castRailRef}
              className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth pb-3 sm:gap-4"
            >
              {cast.map((member) => {
                const photo = imageUrl(member.profile_path);
                return (
                  <Link
                    key={member.id}
                    to={`/buscar?q=${encodeURIComponent(member.name)}`}
                    aria-label={`Buscar outros títulos com ${member.name}`}
                    title={`Outros títulos com ${member.name}`}
                    className="group w-36 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 bg-card-bg transition-colors hover:border-amber-400/50 sm:w-44"
                  >
                    <div className="aspect-[3/4] bg-white/5">
                      {photo ? (
                        <img src={photo} alt={member.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        <div className="poster-placeholder h-full w-full" />
                      )}
                    </div>
                    <div className="p-2.5 sm:p-3">
                      <p className="line-clamp-2 min-h-8 text-xs font-bold leading-snug sm:min-h-10 sm:text-sm" title={member.name}>{member.name}</p>
                      {member.character && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-gray-300 sm:text-xs" title={member.character}>{member.character}</p>
                      )}
                      <p className="mt-1.5 text-[11px] font-semibold text-amber-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        Ver outros títulos
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}
