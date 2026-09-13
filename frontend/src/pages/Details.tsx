import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getBrazilianCertification, getMediaType, getTitle, getYear, imageUrl, type Episode, type MediaItem, type Season } from '../lib/tmdb';

export default function Details() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [season, setSeason] = useState<Season | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const castRailRef = useRef<HTMLDivElement>(null);
  const validType = type === 'tv' ? 'tv' : 'movie';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/tmdb/${validType}/${id}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<MediaItem> : Promise.reject())
      .then((data) => {
        setItem(data);
        setSeason(data.seasons?.find((entry) => entry.season_number > 0) ?? null);
      })
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id, validType]);

  useEffect(() => {
    if (!item || validType !== 'tv' || !season) return;
    const controller = new AbortController();
    setEpisodes([]);
    setSelectedEpisode(null);
    fetch(`/api/tmdb/tv/${item.id}/season/${season.season_number}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<{ episodes?: Episode[] }> : Promise.reject())
      .then((data) => {
        const nextEpisodes = data.episodes ?? [];
        setEpisodes(nextEpisodes);
        setSelectedEpisode(nextEpisodes[0] ?? null);
      })
      .catch(() => setEpisodes([]));
    return () => controller.abort();
  }, [item, season, validType]);

  if (loading) return <main className="min-h-screen animate-pulse bg-card-bg pt-16" />;
  if (!item) return <main className="container mx-auto min-h-screen px-4 pb-20 pt-28"><h1 className="text-3xl font-black">Título indisponível</h1><p className="mt-3 text-gray-400">Não foi possível carregar as informações deste título.</p><Link to="/" className="mt-6 inline-flex items-center gap-2 text-neon-blue hover:text-white"><ArrowLeft size={18} /> Voltar ao início</Link></main>;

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
  const scrollCast = (direction: -1 | 1) => castRailRef.current?.scrollBy({ left: direction * 600, behavior: 'smooth' });

  return (
    <main className="relative min-h-screen overflow-hidden pt-16">
      {backdrop && <img src={backdrop} alt="" className="absolute inset-0 h-[72vh] w-full object-cover opacity-45" />}
      <div className="absolute inset-x-0 top-16 h-[72vh] bg-gradient-to-t from-dark-bg via-dark-bg/65 to-dark-bg/20" />
      <section className="container relative z-10 mx-auto px-4 pb-16 pt-20">
        <Link to={isSeries ? '/series' : '/filmes'} className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-gray-300 hover:text-white"><ArrowLeft size={18} /> Voltar</Link>
        <section className="grid gap-8 md:grid-cols-[220px_1fr] md:items-end">
          <div className="mx-auto w-44 overflow-hidden rounded-xl bg-card-bg shadow-2xl md:mx-0 md:w-full">
            {poster ? <img src={poster} alt={`Capa de ${title}`} className="aspect-[2/3] h-full w-full object-cover" /> : <div className="poster-placeholder aspect-[2/3]" />}
          </div>
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-neon-blue">{isSeries ? 'Série' : 'Filme'}</p>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">{title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-gray-200">
              {rating !== undefined && <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-400/15 px-3 py-1.5 font-bold text-yellow-300"><Star size={17} fill="currentColor" /> {rating.toFixed(1)} / 10 <span className="font-normal text-yellow-100">• nota TMDB</span></span>}
              {certification && <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 font-bold">Classificação: {certification}</span>}
              {year && <span className="flex items-center gap-1.5"><CalendarDays size={16} /> {year}</span>}
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-gray-100">{item.overview || 'A sinopse deste título ainda não está disponível.'}</p>
          </div>
        </section>

        {isSeries && <section className="mt-10 rounded-2xl border border-white/10 bg-black/30 p-5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">Episódios</h2><label className="flex items-center gap-3 text-sm text-gray-300">Temporada<select value={season?.season_number ?? ''} onChange={(event) => setSeason(item.seasons?.find((entry) => entry.season_number === Number(event.target.value)) ?? null)} className="rounded-lg border border-white/15 bg-card-bg px-3 py-2 text-white outline-none focus:border-neon-purple">{item.seasons?.filter((entry) => entry.season_number > 0).map((entry) => <option key={entry.season_number} value={entry.season_number}>{entry.name || `Temporada ${entry.season_number}`}</option>)}</select></label></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{episodes.map((entry) => <button key={entry.id} onClick={() => setSelectedEpisode(entry)} className={`rounded-lg border p-3 text-left transition-colors ${selectedEpisode?.id === entry.id ? 'border-neon-purple bg-neon-purple/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}><span className="block text-xs text-gray-400">Episódio {entry.episode_number}</span><span className="mt-1 block truncate font-semibold">{entry.name}</span></button>)}</div>
        </section>}

        {cast.length > 0 && <section className="mt-10"><div className="flex items-center justify-between gap-4"><div><h2 className="text-2xl font-black">Elenco principal</h2><p className="mt-1 text-sm text-gray-400">Deslize ou use as setas para ver mais.</p></div><div className="flex gap-2"><button onClick={() => scrollCast(-1)} aria-label="Ver atores anteriores" className="rounded-full border border-white/20 p-2 hover:bg-white/10"><ChevronLeft size={20} /></button><button onClick={() => scrollCast(1)} aria-label="Ver mais atores" className="rounded-full border border-white/20 p-2 hover:bg-white/10"><ChevronRight size={20} /></button></div></div><div ref={castRailRef} className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{cast.map((member) => { const photo = imageUrl(member.profile_path); return <article key={member.id} className="w-36 shrink-0 snap-start overflow-hidden rounded-xl border border-white/10 bg-card-bg sm:w-40"><div className="aspect-[3/4] bg-white/5">{photo ? <img src={photo} alt={member.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="poster-placeholder h-full w-full" />}</div><div className="p-3"><p className="truncate font-bold">{member.name}</p>{member.character && <p className="mt-1 truncate text-xs text-gray-400">{member.character}</p>}</div></article>; })}</div></section>}

        <section className="mt-10 rounded-2xl border border-white/10 bg-card-bg/85 p-5 shadow-2xl backdrop-blur-sm"><h2 className="text-xl font-bold">Assistir</h2>{episodeRequired && <p className="mt-2 text-sm text-yellow-200">Escolha um episódio para iniciar a reprodução.</p>}<div className="mt-4 flex flex-wrap gap-3"><button disabled={episodeRequired} onClick={() => navigate(playerPath())} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-black hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"><Play size={18} fill="currentColor" /> Ver fontes autorizadas</button></div></section>
      </section>
    </main>
  );
}
