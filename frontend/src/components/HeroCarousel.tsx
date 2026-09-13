import { Info, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getMediaType, getTitle, getYear, imageUrl, type MediaItem } from '../lib/tmdb';

interface HeroCarouselProps {
  items: MediaItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export default function HeroCarousel({ items, activeIndex, onSelect }: HeroCarouselProps) {
  const item = items[activeIndex] ?? items[0];
  if (!item) return <div className="h-[72vh] min-h-[560px] animate-pulse bg-card-bg" />;

  const title = getTitle(item);
  const year = getYear(item);
  const backdrop = imageUrl(item.backdrop_path, 'original');
  const detailsPath = `/detalhes/${getMediaType(item)}/${item.id}`;

  return (
    <section className="relative flex h-[78vh] min-h-[560px] w-full items-center" aria-label={`Destaque: ${title}`}>
      <div className="absolute inset-0 z-0">
        {backdrop && <img
          src={backdrop}
          alt=""
          className="h-full w-full object-cover"
        />}
        <div className="absolute inset-0 bg-gradient-to-r from-dark-bg via-dark-bg/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-bg via-dark-bg/15 to-transparent" />
      </div>

      <div className="container relative z-10 mx-auto px-4 pt-20">
        <div className="max-w-2xl space-y-6">
          <div className="flex items-center gap-3 text-xs font-bold tracking-wider">
            <span className="rounded border border-neon-purple/30 bg-neon-purple/20 px-2 py-1 text-neon-purple">EM DESTAQUE</span>
            {year && <span className="text-gray-300">{year}</span>}
            {item.vote_average && <span className="flex items-center gap-1 text-yellow-400">★ {item.vote_average.toFixed(1)}</span>}
          </div>
          
          <h1 className="text-5xl font-black leading-tight text-white drop-shadow-lg md:text-7xl">{title}</h1>
          
          {item.overview && <p className="line-clamp-3 max-w-xl text-lg leading-relaxed text-gray-200">{item.overview}</p>}
          
          <div className="flex items-center gap-4 pt-4">
            <Link to={detailsPath} className="flex items-center gap-2 rounded-full bg-white px-8 py-3 font-bold text-black transition-colors hover:bg-gray-200">
              <Play className="w-5 h-5 fill-current" />
              Ver detalhes
            </Link>
            <Link to={detailsPath} className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-8 py-3 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20">
              <Info className="w-5 h-5" />
              Mais Informações
            </Link>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-9 left-1/2 z-20 flex -translate-x-1/2 gap-2" aria-label="Selecionar destaque">
        {items.slice(0, 5).map((slide, index) => (
          <button
            aria-label={`Exibir ${getTitle(slide)}`}
            aria-pressed={index === activeIndex}
            className={`h-1 rounded-full transition-all ${index === activeIndex ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'}`}
            key={slide.id}
            onClick={() => onSelect(index)}
          />
        ))}
      </div>
    </section>
  );
}
