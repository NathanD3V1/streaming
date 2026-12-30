import { ArrowLeft, Bookmark, CalendarDays, Check, ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getBrazilianCertification, getMediaType, getTitle, getYear, imageUrl, type Episode, type MediaItem, type Season } from '../lib/tmdb';
import { apiUrl } from '../lib/api';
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
  const castRailRef = useRef<HTMLDivElement>(null);
  const validType = type === 'tv' ? 'tv' : 'movie';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(apiUrl(`/api/tmdb/${validType}/${id}`), { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<MediaItem>) : Promise.reject()))
      .then((data) => {
        setItem(data);
        setSeason(data.seasons?.find((entry) => entry.season_number > 0) ?? null);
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

  if (loading) return <main className="min-h-screen animate-pulse bg-card-bg pt-16" />;
  if (!item) {
    return (
      <main className="mx-auto min-h-screen max-w-7xl px-4 pb-24 pt-24 sm:px-6">
        <h1 className="text-3xl font-black text-white">Título indisponível</h1>
        <p className="mt-3 text-gray-400">Não foi possível carregar as informações deste título.</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-amber-400 hover:text-white">
          <ArrowLeft size={18} /> Voltar ao início
        </Link>
      </main>
    );
  }

  const title = getTitle(item);
  const isSeries = getMediaType(item) === 'tv';
  const backdrop = imageUrl(item.backdrop_path, 'original');
  const poster = imageUrl(item.poster_path);
  const year = getYear(item);
  const rating = item.vote_average;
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
    <main className="relative min-h-screen overflow-hidden pb-28 pt-16 md:pb-16">
      {backdrop && (
        <img
          src={backdrop}
          alt=""
          className="absolute inset-x-0 top-0 h-[58vh] w-full object-cover opacity-40 sm:h-[68vh]"
        />
      )}
      <div className="absolute inset-x-0 top-0 h-[58vh] bg-gradient-to-t from-dark-bg via-dark-bg/75 to-black/30 sm:h-[68vh]" />

      <section className="relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        <Link
          to={isSeries ? '/series' : '/filmes'}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-gray-200 transition-colors hover:bg-white/10 hover:text-white sm:mb-7 sm:text-sm"
        >
          <ArrowLeft size={16} /> Voltar
        </Link>

        <div className="grid gap-6 md:grid-cols-[210px_1fr] md:items-end md:gap-8">
          <div className="mx-auto w-36 overflow-hidden rounded-2xl border border-white/10 bg-card-bg shadow-2xl sm:w-44 md:mx-0 md:w-full">
            {poster ? (
              <img src={poster} alt={`Capa de ${title}`} className="aspect-[2/3] h-full w-full object-cover" />
            ) : (
              <div className="poster-placeholder aspect-[2/3]" />
            )}
          </div>

          <div className="max-w-3xl">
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
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-200 sm:text-base">
              {item.overview || 'A sinopse deste título ainda não está disponível.'}
            </p>

            {/* Ações principais logo no cabeçalho */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={episodeRequired}
                onClick={() => navigate(playerPath())}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-black text-black shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02] hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play size={18} fill="currentColor" />
                {isSeries && selectedEpisode
                  ? `Assistir S${String(season?.season_number ?? 1).padStart(2, '0')}E${String(selectedEpisode.episode_number).padStart(2, '0')}`
                  : 'Assistir agora'}
              </button>

              <button
                type="button"
                onClick={() => setSaved(toggleWatchlist(item, validType))}
                aria-pressed={saved}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold transition-colors ${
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
                  <span className="block text-xs text-gray-400">Episódio {entry.episode_number}</span>
                  <span className="mt-1 block truncate font-semibold text-white">{entry.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {cast.length > 0 && (
          <section className="mt-8 sm:mt-10">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black sm:text-2xl">Elenco principal</h2>
                <p className="mt-1 text-xs text-gray-400 sm:text-sm">Deslize ou use as setas para ver mais.</p>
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
                  <article
                    key={member.id}
                    className="w-32 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 bg-card-bg sm:w-40"
                  >
                    <div className="aspect-[3/4] bg-white/5">
                      {photo ? (
                        <img src={photo} alt={member.name} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <div className="poster-placeholder h-full w-full" />
                      )}
                    </div>
                    <div className="p-2.5 sm:p-3">
                      <p className="truncate text-xs font-bold sm:text-sm">{member.name}</p>
                      {member.character && (
                        <p className="mt-0.5 truncate text-[11px] text-gray-400 sm:text-xs">{member.character}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
