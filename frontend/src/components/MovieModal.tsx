import { useState } from 'react';
import { Play, X, Download, Cast } from 'lucide-react';
import VideoPlayer from './VideoPlayer';

interface MovieModalProps {
  movie: any;
  onClose: () => void;
}

export default function MovieModal({ movie, onClose }: MovieModalProps) {
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<'torrent' | 'embed' | 'brazuca' | 'imbl'>('embed');

  if (playing) {
    return (
      <VideoPlayer 
        type="movie" 
        tmdbId={movie.id} 
        mode={mode} 
        onClose={() => setPlaying(false)} 
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative w-full max-w-4xl bg-dark-bg rounded-2xl overflow-hidden shadow-2xl shadow-neon-purple/20 flex flex-col md:flex-row z-10 max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 z-20 w-8 h-8 bg-black/50 hover:bg-black rounded-full flex items-center justify-center text-white transition-colors">
          <X className="w-5 h-5" />
        </button>

        <div className="w-full md:w-1/3 aspect-[2/3] md:aspect-auto">
          <img 
            src={movie.image} 
            alt={movie.title} 
            className="w-full h-full object-cover"
          />
        </div>

        <div className="w-full md:w-2/3 p-6 md:p-8 flex flex-col">
          <h2 className="text-3xl md:text-4xl font-black text-white mb-2">{movie.title}</h2>
          <div className="flex items-center gap-3 text-sm text-gray-300 mb-6 font-medium">
            <span>{movie.year}</span>
            <span className="px-2 py-0.5 border border-gray-600 rounded text-xs">HD</span>
            <span className="text-yellow-500 flex items-center gap-1">★ {movie.rating}</span>
          </div>

          <p className="text-gray-300 mb-8 leading-relaxed">
            Sinopse indisponível no momento. Mas com certeza é um excelente título para assistir!
          </p>

          <div className="mt-auto space-y-6">
            <div className="space-y-3">
              <label className="text-sm text-gray-300 font-semibold uppercase tracking-wider">Fonte de Reprodução</label>
              <select 
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-neon-purple transition-colors appearance-none"
              >
                <option value="embed">🌐 Embed (Recomendado)</option>
                <option value="torrent">🔗 Torrent P2P</option>
                <option value="brazuca">🇧🇷 Brazuca (Dublado)</option>
                <option value="imbl">🎬 IMBL Player</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <button 
                onClick={() => setPlaying(true)}
                className="flex-1 bg-gradient-to-r from-neon-purple to-neon-blue text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-neon-purple/30"
              >
                <Play className="w-5 h-5 fill-current" />
                Assistir
              </button>
              
              <button className="flex-1 bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors">
                <Download className="w-5 h-5" />
                Baixar
              </button>
            </div>
            
            <div className="text-center">
              <button onClick={() => setPlaying(true)} className="text-gray-300 hover:text-neon-blue text-sm flex items-center justify-center gap-2 w-full transition-colors">
                <Cast className="w-4 h-4" />
                Espelhar para TV
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
