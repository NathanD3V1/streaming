import { Calendar, Clock, Play, Radio, Search, Trophy, Tv } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildWarezCdnChannelUrl,
  getWarezCalendar,
  getWarezChannels,
  getWarezEvents,
  getWarezGuide,
  type WarezCalendarEntry,
  type WarezChannel,
  type WarezEvent,
  type WarezGuideChannel,
  type WarezGuideProgramme,
} from '../lib/warezcdn';

type TabKind = 'canais' | 'eventos' | 'guia' | 'calendario';

function formatXmltvTime(raw: string): string {
  if (!raw || raw.length < 12) return raw;
  const hh = raw.slice(8, 10);
  const mm = raw.slice(10, 12);
  const dd = raw.slice(6, 8);
  const mo = raw.slice(4, 6);
  return `${dd}/${mo} ${hh}:${mm}`;
}

export default function Canais() {
  const [tab, setTab] = useState<TabKind>('canais');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [onlyLiveEvents, setOnlyLiveEvents] = useState(false);

  const [channels, setChannels] = useState<WarezChannel[]>([]);
  const [events, setEvents] = useState<WarezEvent[]>([]);
  const [guideChannels, setGuideChannels] = useState<WarezGuideChannel[]>([]);
  const [guideProgrammes, setGuideProgrammes] = useState<WarezGuideProgramme[]>([]);
  const [selectedGuideChannel, setSelectedGuideChannel] = useState('');
  const [calendar, setCalendar] = useState<WarezCalendarEntry[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    if (tab === 'canais') {
      getWarezChannels({ q: query.trim() || undefined }, controller.signal)
        .then((res) => setChannels(res.data ?? []))
        .catch((err) => {
          if (err?.name !== 'AbortError') setError('Não foi possível carregar os canais.');
        })
        .finally(() => setLoading(false));
    } else if (tab === 'eventos') {
      getWarezEvents(
        {
          q: query.trim() || undefined,
          status: onlyLiveEvents ? 'live' : undefined,
        },
        controller.signal,
      )
        .then((res) => setEvents(res.data ?? []))
        .catch((err) => {
          if (err?.name !== 'AbortError') setError('Não foi possível carregar os eventos.');
        })
        .finally(() => setLoading(false));
    } else if (tab === 'guia') {
      getWarezGuide(selectedGuideChannel || undefined, controller.signal)
        .then((res) => {
          setGuideChannels(res.channels ?? []);
          setGuideProgrammes(res.programmes ?? []);
          if (!selectedGuideChannel && res.channels?.length) {
            setSelectedGuideChannel(res.channels[0].id);
          }
        })
        .catch((err) => {
          if (err?.name !== 'AbortError') setError('Não foi possível carregar o guia de programação.');
        })
        .finally(() => setLoading(false));
    } else if (tab === 'calendario') {
      getWarezCalendar(controller.signal)
        .then((res) => setCalendar(Array.isArray(res) ? res : []))
        .catch((err) => {
          if (err?.name !== 'AbortError') setError('Não foi possível carregar o calendário.');
        })
        .finally(() => setLoading(false));
    }

    return () => controller.abort();
  }, [tab, query, onlyLiveEvents, selectedGuideChannel]);

  const channelCategories = useMemo(() => {
    const set = new Set<string>(['Todos']);
    for (const ch of channels) {
      if (ch.category) set.add(ch.category);
    }
    return Array.from(set);
  }, [channels]);

  const filteredChannels = useMemo(() => {
    if (selectedCategory === 'Todos') return channels;
    return channels.filter((ch) => ch.category === selectedCategory);
  }, [channels, selectedCategory]);

  const filteredCalendar = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = term
      ? calendar.filter(
          (entry) =>
            entry.title?.toLowerCase().includes(term) ||
            entry.episode?.toLowerCase().includes(term),
        )
      : calendar;
    return list.slice(0, 60);
  }, [calendar, query]);

  const filteredProgrammes = useMemo(() => {
    const term = query.trim().toLowerCase();
    const base = selectedGuideChannel
      ? guideProgrammes.filter((p) => p.channel === selectedGuideChannel)
      : guideProgrammes;
    const filtered = term
      ? base.filter(
          (p) =>
            p.title.toLowerCase().includes(term) ||
            p.desc?.toLowerCase().includes(term),
        )
      : base;
    return filtered.slice(0, 80);
  }, [guideProgrammes, selectedGuideChannel, query]);

  return (
    <div className="min-h-screen bg-dark-bg pb-14 pt-24 text-white">
      <div className="app-container">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">WarezCDN</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
              Canais, Eventos & Guia
            </h1>
          </div>

          <div className="relative w-full sm:w-80">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar canal, evento ou programa..."
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-400 focus:border-amber-400/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('canais')}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'canais'
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Tv size={16} /> Canais
          </button>
          <button
            type="button"
            onClick={() => setTab('eventos')}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'eventos'
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Trophy size={16} /> Eventos
          </button>
          <button
            type="button"
            onClick={() => setTab('guia')}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'guia'
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Clock size={16} /> Guia de Programação
          </button>
          <button
            type="button"
            onClick={() => setTab('calendario')}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'calendario'
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
            }`}
          >
            <Calendar size={16} /> Calendário
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center text-sm text-gray-300">Carregando dados do WarezCDN...</div>
        )}

        {!loading && tab === 'canais' && (
          <>
            {channelCategories.length > 1 && (
              <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
                {channelCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'border-amber-400 bg-amber-400/20 text-white'
                        : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {filteredChannels.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-300">Nenhum canal encontrado.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
                {filteredChannels.map((channel) => {
                  const embedUrl = channel.embed_url || buildWarezCdnChannelUrl(channel.id);
                  const playerTo = `/player/canal/${encodeURIComponent(channel.id)}?title=${encodeURIComponent(channel.name)}&url=${encodeURIComponent(embedUrl)}`;
                  return (
                    <Link
                      key={channel.id}
                      to={playerTo}
                      className="group flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-all hover:border-amber-400/40 hover:bg-white/[0.07]"
                    >
                      <div className="flex h-20 items-center justify-center rounded-lg bg-black/50 p-3">
                        {channel.logo_url ? (
                          <img
                            src={channel.logo_url}
                            alt={channel.name}
                            className="max-h-full max-w-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <Radio className="text-amber-400" size={28} />
                        )}
                      </div>
                      <div className="mt-3">
                        <h2 className="truncate text-sm font-bold text-white group-hover:text-amber-300">
                          {channel.name}
                        </h2>
                        <div className="mt-1 flex items-center justify-between text-xs text-gray-300">
                          <span>{channel.category || 'TV ao Vivo'}</span>
                          <Play size={13} className="text-amber-400" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}

        {!loading && tab === 'eventos' && (
          <>
            <div className="mb-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOnlyLiveEvents((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  onlyLiveEvents
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                {onlyLiveEvents ? 'Mostrando apenas Ao Vivo' : 'Filtrar Ao Vivo'}
              </button>
            </div>

            {events.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-300">
                Nenhum evento esportivo disponível no momento.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((ev, idx) => {
                  const evTitle = ev.title || ev.name || 'Evento Esportivo';
                  const evUrl = ev.play_event_url || ev.page_url || '';
                  const slug = ev.slug || String(ev.id || idx);
                  const playerTo = evUrl
                    ? `/player/canal/${encodeURIComponent(slug)}?title=${encodeURIComponent(evTitle)}&url=${encodeURIComponent(evUrl)}`
                    : '#';
                  return (
                    <div
                      key={slug}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-gray-300">
                          <span>{ev.sport || ev.competition || 'Esporte'}</span>
                          {ev.status && (
                            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                              {ev.status}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 text-base font-bold text-white">{evTitle}</h2>
                        {ev.start_time && (
                          <p className="mt-1 text-xs text-gray-300">{ev.start_time}</p>
                        )}
                      </div>
                      {evUrl && (
                        <Link
                          to={playerTo}
                          className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-black transition-colors hover:bg-amber-300"
                        >
                          <Play size={14} className="fill-current" /> Assistir Evento
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {!loading && tab === 'guia' && (
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-white/10 bg-white/[0.03] p-2">
              {guideChannels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedGuideChannel(ch.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    selectedGuideChannel === ch.id
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'text-gray-300 hover:bg-white/5'
                  }`}
                >
                  {ch.displayName}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredProgrammes.length === 0 ? (
                <p className="py-12 text-center text-sm text-gray-300">
                  Nenhuma programação encontrada para este canal.
                </p>
              ) : (
                filteredProgrammes.map((prog, index) => (
                  <div
                    key={`${prog.channel}-${prog.start}-${index}`}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-300">
                      <span>
                        {formatXmltvTime(prog.start)} — {formatXmltvTime(prog.stop)}
                      </span>
                      {prog.category && (
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-gray-300">
                          {prog.category}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-white">{prog.title}</h3>
                    {prog.desc && <p className="mt-1 text-xs text-gray-300">{prog.desc}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {!loading && tab === 'calendario' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCalendar.map((entry, idx) => {
              const hasIds = entry.tmdb_id && entry.season && entry.number;
              const to = hasIds
                ? `/player/tv/${entry.tmdb_id}?season=${entry.season}&episode=${entry.number}`
                : entry.tmdb_id
                  ? `/detalhes/tv/${entry.tmdb_id}`
                  : '#';
              return (
                <Link
                  key={`${entry.tmdb_id || entry.title}-${entry.season}-${entry.number}-${idx}`}
                  to={to}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition-colors hover:border-amber-400/40 hover:bg-white/[0.07]"
                >
                  {entry.poster ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w185${entry.poster}`}
                      alt={entry.title}
                      className="h-20 w-14 shrink-0 rounded-lg object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <Calendar size={18} className="text-gray-300" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{entry.title}</p>
                    {entry.episode && (
                      <p className="truncate text-xs text-gray-300">
                        S{String(entry.season ?? 1).padStart(2, '0')}E
                        {String(entry.number ?? 1).padStart(2, '0')} — {entry.episode}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-gray-300">
                      {entry.air_date && <span>{entry.air_date}</span>}
                      {entry.status && (
                        <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-amber-300">
                          {entry.status}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
