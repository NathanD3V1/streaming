import { useEffect, useState } from 'react';
import { Plyr } from 'plyr-react';
import 'plyr/dist/plyr.css';

interface VideoPlayerProps {
  type: 'movie' | 'tv';
  tmdbId: number | string;
  mode: 'torrent' | 'embed' | 'brazuca' | 'imbl';
  magnetUrl?: string; // For torrent
  season?: number;
  episode?: number;
  onClose: () => void;
}

export default function VideoPlayer({ type, tmdbId, mode, magnetUrl, season, episode, onClose }: VideoPlayerProps) {
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    
    // Resolve source based on mode
    if (mode === 'torrent') {
      if (magnetUrl) {
        setVideoSrc(`/stream?magnet=${encodeURIComponent(magnetUrl)}`);
      } else {
        // Here we'd call the backend to get the torrent magnet for the tmdbId
        // Fake it for now
        setVideoSrc(`/stream?tmdbId=${tmdbId}&type=${type}`);
      }
      setLoading(false);
    } 
    else if (mode === 'embed') {
      // Load generic embed
      setVideoSrc(`https://player.autoembed.cc/embed/${type}/${tmdbId}${type === 'tv' ? `/${season}/${episode}` : ''}`);
      setLoading(false);
    }
    else if (mode === 'brazuca') {
      // Load brazuca embed (example)
      setVideoSrc(`https://brazuca.com/embed/${type}/${tmdbId}`);
      setLoading(false);
    }
    else if (mode === 'imbl') {
      // Load imbl embed (example)
      setVideoSrc(`https://imbl.com/embed/${type}/${tmdbId}`);
      setLoading(false);
    }
  }, [mode, tmdbId, type, magnetUrl, season, episode]);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">
      <div className="absolute top-0 w-full p-4 z-10 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={onClose} className="text-white hover:text-neon-purple font-bold text-xl px-4 py-2 bg-black/40 rounded-full backdrop-blur-sm">
          ← Voltar
        </button>
        <div className="text-white font-semibold">
          {mode.toUpperCase()}
        </div>
      </div>
      
      <div className="flex-1 w-full h-full relative flex items-center justify-center">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-neon-purple border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        
        {(mode === 'embed' || mode === 'brazuca' || mode === 'imbl') ? (
          <iframe 
            src={videoSrc}
            className="w-full h-full"
            allowFullScreen
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          ></iframe>
        ) : (
          <div className="w-full h-full">
            {videoSrc && (
              <Plyr
                source={{
                  type: 'video',
                  sources: [{ src: videoSrc, type: 'video/mp4' }]
                }}
                options={{
                  autoplay: true,
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
