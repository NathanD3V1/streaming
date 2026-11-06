import { ArrowLeft, Cast, Captions, ChevronRight, LoaderCircle, Play, Radio, Server, SkipForward, Tv, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getTitle, imageUrl, type MediaItem, type MediaType, type Episode } from '../lib/tmdb';
import { saveToHistory } from '../lib/watchHistory';
import { useCast } from '../lib/useCast';
import { Plyr } from 'plyr-react';
import 'plyr/dist/plyr.css';

type PlaybackSource = { id: string; name: string; kind: 'embed' | 'file' | 'torrent'; url: string; language: string; subtitles: string[] };

interface NextEpisodeInfo {
  season: number;
  episode: number;
  name: string;
  still_path?: string | null;
}

export default function Player() {
  const navigate = useNavigate();
  const { type, id } = useParams();
  const [params] = useSearchParams();
  const season = params.get('season');
  const episode = params.get('episode');
  const isSeries = type === 'tv';
  const [item, setItem] = useState<MediaItem | null>(null);
  const [sources, setSources] = useState<PlaybackSource[]>([]);
  const [activeSource, setActiveSource] = useState(0);
  const [status, setStatus] = useState('Carregando player...');
  const [error, setError] = useState('');
  const cast = useCast();

  // Próximo episódio
  const [nextEpisode, setNextEpisode] = useState<NextEpisodeInfo | null>(null);
  const [showNextOverlay, setShowNextOverlay] = useState(false);
  const [nextCountdown, setNextCountdown] = useState(10);

  // Busca dados do título
  useEffect(() => {
    const controller = new AbortController();
    const endpoint = isSeries ? `/api/tmdb/tv/${id}` : `/api/tmdb/movie/${id}`;
    fetch(endpoint, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<MediaItem>) : Promise.reject()))
      .then(setItem)
      .catch(() => {});
    return () => controller.abort();
  }, [id, isSeries]);

  // Salva no histórico "Continuar Assistindo"
  useEffect(() => {
    if (!item || !id || !type) return;
    const mediaType = (type === 'tv' ? 'tv' : 'movie') as MediaType;
    saveToHistory({
      id: item.id,
      type: mediaType,
      title: getTitle(item),
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      vote_average: item.vote_average,
      release_date: item.release_date,
      first_air_date: item.first_air_date,
      sourceId: sources[activeSource]?.id,
      season: season ? Number(season) : undefined,
      episode: episode ? Number(episode) : undefined,
    });
  }, [item, id, type, season, episode]);

  // Busca informações do próximo episódio
  useEffect(() => {
    if (!isSeries || !id || !season || !episode || !item) {
      setNextEpisode(null);
      return;
    }

    const controller = new AbortController();
    const currentSeason = Number(season);
    const currentEpisode = Number(episode);

    // Busca episódios da temporada atual
    fetch(`/api/tmdb/tv/${id}/season/${currentSeason}`, { signal: controller.signal })
      .then((res) => res.ok ? res.json() : Promise.reject())
      .then((seasonData: { episodes?: Episode[] }) => {
        const episodes = seasonData.episodes ?? [];
        const nextEp = episodes.find((ep) => ep.episode_number === currentEpisode + 1);

        if (nextEp) {
          // Próximo episódio na mesma temporada
          setNextEpisode({
            season: currentSeason,
            episode: nextEp.episode_number,
            name: nextEp.name,
            still_path: nextEp.still_path,
          });
        } else {
          // Verifica se existe próxima temporada
          const seasons = item.seasons ?? [];
          const nextSeasonData = seasons.find((s) => s.season_number === currentSeason + 1);
          if (nextSeasonData && nextSeasonData.episode_count > 0) {
            // Busca primeiro episódio da próxima temporada
            fetch(`/api/tmdb/tv/${id}/season/${currentSeason + 1}`, { signal: controller.signal })
              .then((res) => res.ok ? res.json() : Promise.reject())
              .then((nextSeasonInfo: { episodes?: Episode[] }) => {
                const firstEp = nextSeasonInfo.episodes?.[0];
                if (firstEp) {
                  setNextEpisode({
                    season: currentSeason + 1,
                    episode: firstEp.episode_number,
                    name: firstEp.name,
                    still_path: firstEp.still_path,
                  });
                } else {
                  setNextEpisode(null);
                }
              })
              .catch(() => setNextEpisode(null));
          } else {
            setNextEpisode(null); // Último episódio da série
          }
        }
      })
      .catch(() => setNextEpisode(null));

    return () => controller.abort();
  }, [isSeries, id, season, episode, item]);

  // Carrega as fontes
  useEffect(() => {
    const controller = new AbortController();
    if (isSeries && (!season || !episode)) {
      setError('Escolha uma temporada e um episódio antes de reproduzir.');
      return;
    }
    
    setError('');
    setStatus('Buscando fontes autorizadas...');
    setShowNextOverlay(false);
    setNextCountdown(10);
    
    setTimeout(() => {
      const isTv = type === 'tv';
      const urlTv = isTv ? `/${season}/${episode}` : '';
      const queryTv = isTv ? `&s=${season}&e=${episode}` : '';
      
      const newSources: PlaybackSource[] = [
        { id: 'warezcdn', name: 'WarezCDN', kind: 'embed', url: `https://warezcdn.sbs/${type === 'tv' ? 'serie' : 'filme'}/${id}${isTv ? `/${season}/${episode}` : ''}`, language: 'PT-BR', subtitles: [] },
        { id: 'vidsrc_to', name: 'VidSrc.to', kind: 'embed', url: `https://vidsrc.to/embed/${type}/${id}${isTv ? `/${season}/${episode}` : ''}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'vidsrc_cc', name: 'VidSrc CC', kind: 'embed', url: `https://vidsrc.cc/v2/embed/${type}/${id}${isTv ? `/${season}/${episode}` : ''}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'vidsrc_me', name: 'VidSrc', kind: 'embed', url: `https://vidsrc.me/embed/${type}?tmdb=${id}${isTv ? `&season=${season}&ep=${episode}` : ''}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'multiembed', name: 'MultiEmbed', kind: 'embed', url: `https://multiembed.mov/?video_id=${id}&tmdb=1${isTv ? `&s=${season}&e=${episode}` : ''}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: '2embed', name: '2Embed', kind: 'embed', url: isTv ? `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}` : `https://www.2embed.cc/embed/${id}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'embedflix', name: 'EmbedFlix', kind: 'embed', url: `https://embedflix.net/${type === 'tv' ? 'tvshow' : 'movie'}/${id}${isTv ? `/${season}-${episode}` : ''}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'moviee', name: 'Moviee', kind: 'embed', url: `https://moviee.tv/embed/${type}/${id}${isTv ? `/${season}/${episode}` : ''}`, language: 'Multi', subtitles: [] },
        { id: 'brazuca', name: 'Brazuca', kind: 'embed', url: `https://brazuca.com/embed/${type}/${id}${urlTv}`, language: 'Dublado', subtitles: [] },
        { id: 'imbl', name: 'IMBL', kind: 'embed', url: `https://imbl.com/embed/${type}/${id}${urlTv}`, language: 'Multi', subtitles: ['PT-BR'] },
        { id: 'torrent', name: 'Torrent P2P', kind: 'torrent', url: `/stream?tmdbId=${id}&type=${type}${queryTv}`, language: 'Original', subtitles: ['PT-BR'] }
      ];
      
      setSources(newSources);
      setActiveSource((prev) => Math.min(prev, newSources.length - 1));
      setStatus('');
    }, 500);

    return () => controller.abort();
  }, [episode, id, isSeries, season, type]);

  const title = item ? getTitle(item) : 'Carregando...';
  const backPath = item ? `/detalhes/${isSeries ? 'tv' : 'movie'}/${item.id}` : '/';
  const source = sources[activeSource];

  // Navega para o próximo episódio mantendo a mesma fonte
  const goToNextEpisode = useCallback(() => {
    if (!nextEpisode || !id) return;
    setShowNextOverlay(false);
    navigate(`/player/tv/${id}?season=${nextEpisode.season}&episode=${nextEpisode.episode}`);
  }, [nextEpisode, id, navigate]);

  // Label formatada do próximo episódio
  const nextEpLabel = useMemo(() => {
    if (!nextEpisode) return '';
    return `S${String(nextEpisode.season).padStart(2, '0')}E${String(nextEpisode.episode).padStart(2, '0')}`;
  }, [nextEpisode]);

  // Countdown do overlay — quando chega a 0, navega automaticamente
  useEffect(() => {
    if (!showNextOverlay || nextCountdown <= 0) return;
    const timer = setInterval(() => {
      setNextCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          goToNextEpisode();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showNextOverlay, nextCountdown, goToNextEpisode]);

  const handleCast = async () => {
    if (!cast.available) return;

    if (!cast.connected) {
      await cast.requestSession();
      return;
    }

    if (source && source.kind !== 'embed') {
      const fullUrl = `${window.location.origin}${source.url}`;
      const subtitle = isSeries && season && episode
        ? `S${season.padStart(2, '0')}E${episode.padStart(2, '0')}`
        : undefined;
      const poster = item?.backdrop_path
        ? imageUrl(item.backdrop_path, 'original')
        : undefined;
      await cast.castMedia(fullUrl, title, subtitle, poster ?? undefined);
    }
  };

  return <main className="min-h-screen bg-black px-4 py-5 text-white md:px-8"><div className="mx-auto max-w-6xl">
    <div className="mb-5 flex items-center justify-between">
      <Link to={backPath} className="inline-flex items-center gap-2 font-semibold text-gray-200 transition-colors hover:text-white"><ArrowLeft size={20} /> Voltar</Link>
      
      <div className="flex items-center gap-3">
        {/* Botão Próximo Episódio no header */}
        {isSeries && nextEpisode && !showNextOverlay && (
          <button
            onClick={goToNextEpisode}
            className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-2 text-sm font-semibold text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
            title={`Próximo: ${nextEpLabel} — ${nextEpisode.name}`}
          >
            <SkipForward size={16} />
            <span className="hidden sm:inline">Próximo ({nextEpLabel})</span>
          </button>
        )}

        {/* Cast Button */}
        {cast.available && (
          <button
            onClick={handleCast}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              cast.connected
                ? 'border border-neon-blue bg-neon-blue/15 text-neon-blue shadow-[0_0_12px_rgba(0,243,255,0.2)]'
                : 'border border-white/20 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white'
            }`}
            title={cast.connected ? `Conectado a ${cast.deviceName}` : 'Transmitir para TV'}
          >
            {cast.connected ? (
              <>
                <Tv size={18} className="text-neon-blue" />
                <span className="hidden sm:inline">{cast.casting ? 'Transmitindo' : cast.deviceName}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); cast.stopCasting(); }}
                  className="ml-1 rounded-full p-0.5 hover:bg-white/10"
                  title="Desconectar"
                >
                  <X size={14} />
                </button>
              </>
            ) : (
              <>
                <Cast size={18} />
                <span className="hidden sm:inline">Transmitir</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>

    <h1 className="mb-5 text-lg font-black md:text-xl">{title}{isSeries && season && episode ? ` — S${season.padStart(2, '0')}E${episode.padStart(2, '0')}` : ''}</h1>
    <section className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#111] shadow-2xl">
      {source?.kind === 'embed' && <iframe title={`Player: ${title}`} src={source.url} className="h-full w-full border-0" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen onLoad={() => setStatus('')} />}
      {source && source.kind !== 'embed' && (
        <Plyr 
          source={{
            type: 'video',
            sources: [{ src: source.url, type: 'video/mp4' }]
          }}
          options={{
            autoplay: true,
            controls: ['play-large', 'play', 'progress', 'current-time', 'mute', 'volume', 'captions', 'settings', 'pip', 'airplay', 'fullscreen'],
          }}
        />
      )}
      {status && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-6 text-center">
          <LoaderCircle className="mb-3 animate-spin text-neon-blue" size={30} />
          <p>{status}</p>
        </div>
      )}
      {error && sources.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-6 text-center">
          <p className="font-semibold text-red-200">{error}</p>
          <Link to={backPath} className="mt-4 rounded-full border border-white/25 px-4 py-2 text-sm hover:bg-white/10">
            Voltar aos detalhes
          </Link>
        </div>
      )}

      {/* Overlay "Próximo Episódio" */}
      {showNextOverlay && nextEpisode && (
        <div className="absolute inset-0 z-30 flex items-end justify-end bg-gradient-to-t from-black via-black/60 to-transparent p-6">
          <div className="flex w-full max-w-md flex-col items-end gap-4 sm:flex-row sm:items-end">
            {/* Preview do próximo */}
            <div className="flex-1 text-right sm:text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Próximo episódio em {nextCountdown}s</p>
              <p className="mt-1 text-lg font-black text-white">{nextEpLabel}</p>
              <p className="text-sm text-gray-300">{nextEpisode.name}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNextOverlay(false)}
                className="rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Cancelar
              </button>
              <button
                onClick={goToNextEpisode}
                className="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-gray-200"
              >
                <Play size={16} className="fill-current" />
                Reproduzir agora
              </button>
            </div>
          </div>
        </div>
      )}
    </section>

    {/* Barra de navegação de episódios */}
    {isSeries && season && episode && (
      <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-300">
            Temporada {season}, Episódio {episode}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {nextEpisode && (
            <button
              onClick={goToNextEpisode}
              className="flex items-center gap-2 rounded-lg bg-neon-purple/20 border border-neon-purple/30 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-neon-purple/30"
            >
              <span>Próximo: {nextEpLabel}</span>
              <ChevronRight size={16} />
            </button>
          )}
          {!nextEpisode && (
            <span className="text-xs text-gray-500">Último episódio</span>
          )}
          {/* Botão para mostrar overlay manualmente */}
          {nextEpisode && !showNextOverlay && (
            <button
              onClick={() => { setNextCountdown(15); setShowNextOverlay(true); }}
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
              title="Autoplay próximo episódio"
            >
              <SkipForward size={16} />
            </button>
          )}
        </div>
      </div>
    )}

    {/* Cast info banner */}
    {cast.connected && cast.casting && (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-neon-blue/20 bg-neon-blue/5 px-4 py-3">
        <Tv size={20} className="shrink-0 text-neon-blue" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">Transmitindo para {cast.deviceName}</p>
          <p className="text-xs text-gray-400">O vídeo está sendo reproduzido na sua TV</p>
        </div>
        <button
          onClick={cast.stopCasting}
          className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-gray-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          Parar
        </button>
      </div>
    )}

    {source && <section className="mt-5 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 text-sm text-gray-300"><Server size={16} /> {source.name}</span><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">Áudio: {source.language}</span>{source.subtitles.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><Captions size={14} /> Legendas: {source.subtitles.join(', ')}</span>}{sources.length > 1 && <div className="ml-auto flex flex-wrap gap-2">{sources.map((entry, index) => <button key={entry.id} onClick={() => { setActiveSource(index); setError(''); setStatus('Trocando de fonte...'); }} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${activeSource === index ? 'border-neon-purple bg-neon-purple/20' : 'border-white/20 bg-white/5 hover:bg-white/10'}`}>{entry.kind === 'embed' ? <Radio className="mr-1 inline" size={13} /> : <Play className="mr-1 inline" size={13} />}{entry.name}</button>)}</div>}</section>}
  </div></main>;
}
