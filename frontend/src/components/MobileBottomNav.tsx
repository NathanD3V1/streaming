import { Clapperboard, Home, Search, Sparkles, Tv } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { prefetchCatalog } from '../lib/tmdb';

const MOBILE_TABS = [
  { to: '/', label: 'Início', icon: Home, prefetch: 'now-playing' },
  { to: '/filmes', label: 'Filmes', icon: Clapperboard, prefetch: 'now-playing' },
  { to: '/series', label: 'Séries', icon: Tv, prefetch: 'popular-tv' },
  { to: '/animes', label: 'Animes', icon: Sparkles, prefetch: 'discover/tv?with_genres=16' },
  { to: '/buscar', label: 'Buscar', icon: Search, prefetch: 'trending/week' },
] as const;

export default function MobileBottomNav() {
  const location = useLocation();
  const isTv = document.documentElement.classList.contains('is-tv');
  const isPlayerRoute = location.pathname.startsWith('/player/');

  if (isTv || isPlayerRoute) {
    return null;
  }

  return (
    <nav
      aria-label="Navegação inferior"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#09090B]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map(({ to, label, icon: Icon, prefetch }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onTouchStart={() => prefetchCatalog(prefetch)}
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors ${
                isActive ? 'bg-amber-400/10 text-amber-400' : 'text-gray-300 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

