import { Bookmark, Check, Info, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMediaType, getTitle, getYear, imageUrl, type MediaItem } from '../lib/tmdb';
import { isInWatchlist, toggleWatchlist, WATCHLIST_EVENT } from '../lib/watchlist';

interface HeroCarouselProps {
  items: MediaItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export default function HeroCarousel({ items, activeIndex, onSelect }: HeroCarouselProps) {
  const slides = items.slice(0, 5);
  const item = slides[activeIndex] ?? slides[0];
  const itemType = item ? getMediaType(item) : 'movie';
  const [saved, setSaved] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!item) return;
    const sync = () => setSaved(isInWatchlist(item.id, itemType));
    sync();
    window.addEventListener(WATCHLIST_EVENT, sync);
    return () => window.removeEventListener(WATCHLIST_EVENT, sync);
  }, [item, itemType]);

  // Pré-carrega os backdrops do carrossel para troca instantânea
  useEffect(() => {
    slides.forEach((slide) => {
      const src = imageUrl(slide.backdrop_path, 'original');
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [items]);

  // Avança destaque automaticamente a cada 12s (pausa com mouse/toque/foco)
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      onSelect((activeIndex + 1) % slides.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [activeIndex, slides.length, onSelect, paused]);

  if (!item) return <div className="h-[58vh] min-h-[410px] animate-pulse bg-card-bg sm:h-[72vh]" />;

  const title = getTitle(item);
  const year = getYear(item);
  const detailsPath = `/detalhes/${itemType}/${item.id}`;
  const playPath = itemType === 'movie' ? `/player/movie/${item.id}` : detailsPath;
  const mediaLabel = itemType === 'tv' ? 'Série' : 'Filme';

  return (
    <section
      className="hero-carousel relative flex min-h-[430px] w-full flex-col justify-end pb-16 pt-24 sm:min-h-[520px] sm:pb-16 sm:pt-28 lg:min-h-[580px]"
      aria-label={`Destaque: ${title}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Backdrops empilhados: crossfade sincronizado com o texto,
            sem a imagem atrasar em relação ao título na troca. */}
        {slides.map((slide, index) => {
          const src = imageUrl(slide.backdrop_path, 'original');
          if (!src) return null;
          return (
            <img
              key={slide.id}
              src={src}
              alt=""
              decoding="async"
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
                index === activeIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/35 to-black/30" />
      </div>

      <div className="app-container relative z-10 w-full">
        <div key={item.id} className="hero-copy max-w-2xl space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-wider sm:text-xs">
            <span className="rounded-md border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-amber-300">
              DESTAQUE • {mediaLabel.toUpperCase()}
            </span>
            {year && <span className="text-gray-200">{year}</span>}
            {item.vote_average && item.vote_average > 0 ? (
              <span className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-amber-300">
                ★ {item.vote_average.toFixed(1)}
              </span>
            ) : null}
          </div>

          <h1 className="text-[clamp(1.6rem,6vw,3.6rem)] font-black leading-[1.08] text-white drop-shadow-lg">
            {title}
          </h1>

          {item.overview && (
            <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-gray-100 sm:line-clamp-3 sm:text-base">
              {item.overview}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3 sm:pt-2">
            <Link
              to={playPath}
              className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-black shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02] hover:bg-amber-300 sm:px-7 sm:py-3 sm:text-sm"
            >
              <Play className="h-4 w-4 fill-current" />
              Assistir agora
            </Link>
            <Link
              to={detailsPath}
              className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:px-6 sm:py-3 sm:text-sm"
            >
              <Info className="h-4 w-4" />
              Detalhes
            </Link>
            <button
              type="button"
              onClick={() => setSaved(toggleWatchlist(item, itemType))}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors sm:px-5 sm:py-3 sm:text-sm ${
                saved
                  ? 'border-amber-400/50 bg-amber-400/20 text-amber-300'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
              aria-pressed={saved}
              title={saved ? 'Remover da Minha Lista' : 'Salvar para ver mais tarde'}
            >
              {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              <span>{saved ? 'Salvo' : 'Salvar'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Indicadores discretos (sem min-height forçado) */}
      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-5" aria-label="Selecionar destaque">
        {slides.map((slide, index) => (
          <button
            type="button"
            aria-label={`Exibir ${getTitle(slide)}`}
            aria-pressed={index === activeIndex}
            className="flex min-h-11 min-w-8 items-center justify-center rounded-full p-2.5"
            key={slide.id}
            onClick={() => onSelect(index)}
          >
            <span
              className={`block h-2 rounded-full transition-all duration-200 ${
                index === activeIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/50 hover:bg-white/80'
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
