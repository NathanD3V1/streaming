import { Play, TreePine } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getMediaType, getTitle, getYear, imageUrl, type MediaItem } from '../lib/tmdb';

interface MediaCardProps {
  item: MediaItem;
  onClick?: () => void;
  christmasPick?: boolean;
  className?: string;
}

export default function MediaCard({ item, onClick, christmasPick = false, className: extraClassName = '' }: MediaCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const title = getTitle(item);
  const year = getYear(item);
  const rating = item.vote_average?.toFixed(1);
  const image = imageUrl(item.poster_path);
  const mediaType = getMediaType(item) === 'tv' ? 'Série' : 'Filme';
  const detailsPath = `/detalhes/${getMediaType(item)}/${item.id}`;

  const innerContent = (
    <>
      {image && !imageFailed ? (
        <>
          {!imageLoaded && (
            <div className="absolute inset-0 animate-pulse bg-zinc-900" aria-hidden="true" />
          )}
          <img
            src={image}
            alt={title}
            className={`h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-55 group-focus-visible:opacity-55 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            loading="eager"
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
          />
        </>
      ) : (
        <div className="poster-placeholder absolute inset-0 bg-gray-800" aria-hidden="true" />
      )}
      
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent" />
      <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">{mediaType}</span>
      {christmasPick && (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-red-200/25 bg-red-600/85 px-2 py-0.5 text-[9px] font-bold text-white shadow-lg shadow-red-950/30 sm:right-3 sm:top-3 sm:py-1 sm:text-[10px]">
          <TreePine className="h-3 w-3" aria-hidden="true" />
          Natal
        </span>
      )}
      
      <div className="absolute inset-0 flex scale-90 items-center justify-center opacity-0 transition-all duration-150 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/95 shadow-[0_0_20px_rgba(245,184,46,0.45)] sm:h-14 sm:w-14">
          <Play className="ml-0.5 h-5 w-5 fill-current text-black sm:h-6 sm:w-6" />
        </div>
      </div>
      
      <div className="absolute bottom-0 left-0 w-full p-2.5 sm:p-3.5">
        <h3 className="mb-0.5 line-clamp-2 text-xs font-bold leading-snug text-white sm:mb-1 sm:text-sm">{title}</h3>
        <div className="flex items-center gap-1.5 text-[11px] text-gray-300 sm:gap-2 sm:text-xs">
          {year && <span>{year}</span>}
          {year && rating && <span>•</span>}
          {rating && <span className="flex items-center gap-0.5 font-medium text-amber-400">★ {rating}</span>}
        </div>
      </div>
    </>
  );

  const className = `media-card group relative block aspect-[2/3] cursor-pointer overflow-hidden rounded-xl bg-card-bg transition-transform duration-150 ease-out hover:z-10 hover:scale-105 focus-visible:z-10 focus-visible:scale-105 hover:shadow-2xl hover:shadow-neon-purple/20 ${extraClassName}`;

  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        className={className}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <Link to={detailsPath} className={className}>
      {innerContent}
    </Link>
  );
}
