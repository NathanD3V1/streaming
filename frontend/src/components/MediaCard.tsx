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
  const title = getTitle(item);
  const year = getYear(item);
  const rating = item.vote_average?.toFixed(1);
  const image = imageUrl(item.poster_path);
  const mediaType = getMediaType(item) === 'tv' ? 'Série' : 'Filme';
  const detailsPath = `/detalhes/${getMediaType(item)}/${item.id}`;

  const innerContent = (
    <>
      {image && !imageFailed ? (
        <img
          src={image}
          alt={title}
          className="h-full w-full object-cover transition-opacity duration-300 group-hover:opacity-55"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="poster-placeholder absolute inset-0 bg-gray-800" aria-hidden="true" />
      )}
      
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
      <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">{mediaType}</span>
      {christmasPick && (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-red-200/25 bg-red-600/85 px-2 py-1 text-[10px] font-bold text-white shadow-lg shadow-red-950/30 backdrop-blur-sm">
          <TreePine className="h-3 w-3" aria-hidden="true" />
          Natal
        </span>
      )}
      
      <div className="absolute inset-0 flex scale-75 items-center justify-center opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
        <div className="w-14 h-14 bg-neon-purple/90 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(157,0,255,0.6)]">
          <Play className="w-6 h-6 text-white fill-current ml-1" />
        </div>
      </div>
      
      <div className="absolute bottom-0 left-0 w-full p-4">
        <h3 className="mb-1 line-clamp-2 font-bold leading-snug text-white">{title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-300">
          {year && <span>{year}</span>}
          {year && rating && <span>•</span>}
          {rating && <span className="text-yellow-500 font-medium flex items-center gap-1">★ {rating}</span>}
        </div>
      </div>
    </>
  );

  const className = `group relative block aspect-[2/3] cursor-pointer overflow-hidden rounded-xl bg-card-bg transition-transform duration-300 hover:z-10 hover:scale-105 hover:shadow-2xl hover:shadow-neon-purple/20 ${extraClassName}`;

  if (onClick) {
    return (
      <div onClick={onClick} className={className}>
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
