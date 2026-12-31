import { Bookmark, Clapperboard, Compass, Flame, Home, Radio, Search, Sparkles, Tv, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { GENRES, prefetchCatalog } from '../lib/tmdb';
import { getWatchlist, WATCHLIST_EVENT } from '../lib/watchlist';

const MAIN_NAV_ITEMS = [
  { to: '/', label: 'Início', icon: Home, prefetch: 'now-playing' },
  { to: '/filmes', label: 'Filmes', icon: Clapperboard, prefetch: 'now-playing' },
  { to: '/series', label: 'Séries', icon: Tv, prefetch: 'popular-tv' },
  { to: '/animes', label: 'Animes', icon: Sparkles, prefetch: 'discover/tv?with_genres=16' },
  { to: '/em-alta', label: 'Em Alta', icon: Flame, prefetch: 'trending/week' },
  { to: '/canais', label: 'Canais & Guia', icon: Radio, prefetch: 'now-playing' },
  { to: '/salvos', label: 'Minha Lista', icon: Bookmark, prefetch: 'now-playing' },
] as const;

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [savedCount, setSavedCount] = useState(() => getWatchlist().length);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isPlayerRoute = location.pathname.startsWith('/player/');

  useEffect(() => {
    setIsMenuOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const syncCount = () => setSavedCount(getWatchlist().length);
    window.addEventListener(WATCHLIST_EVENT, syncCount);
    return () => window.removeEventListener(WATCHLIST_EVENT, syncCount);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsSearchOpen(false);
        return;
      }
      // Atalhos de busca: "/" ou Ctrl/Cmd+K (nunca enquanto digita num campo).
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(
        target?.closest('input, textarea, select, [contenteditable="true"]'),
      );
      const isSearchShortcut =
        e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k');
      if (!isSearchShortcut || isTyping || isPlayerRoute) return;
      e.preventDefault();
      if (location.pathname === '/buscar') {
        document.querySelector<HTMLInputElement>('[data-search-input]')?.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setIsMenuOpen(false);
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlayerRoute, location.pathname]);

  if (isPlayerRoute) {
    return null;
  }

  const handleSearch = (formData: FormData) => {
    const query = String(formData.get('q') ?? '').trim();
    if (query) {
      navigate(`/buscar?q=${encodeURIComponent(query)}`);
      setIsSearchOpen(false);
    }
  };

  const currentSection =
    MAIN_NAV_ITEMS.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    )?.label ?? (location.pathname.startsWith('/genero') ? 'Gêneros' : 'Explorar');

  return (
    <>
      <header
        className={`app-navbar fixed top-0 left-0 right-0 z-50 transition-colors duration-200 pt-[env(safe-area-inset-top)] ${
          scrolled || isMenuOpen || isSearchOpen
            ? 'border-b border-white/10 bg-[#09090B]/98 shadow-lg shadow-black/40 backdrop-blur-md'
            : 'border-b border-white/5 bg-[#09090B]/92 backdrop-blur-md'
        }`}
      >
        <div className="main-nav-inner app-container flex h-14 items-center justify-between gap-2 sm:h-16">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2 rounded-xl px-1 py-1 focus-visible:outline-none"
              aria-label="CNPJOTO Início"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-400/40 bg-black text-sm font-black text-amber-400 shadow-[0_0_12px_rgba(245,184,46,0.25)] sm:h-8 sm:w-8 sm:text-base">
                C
              </span>
              <span className="hidden text-base font-black tracking-tight text-white min-[430px]:inline sm:text-xl">
                CNPJOTO<span className="text-amber-400">.</span>
              </span>
            </Link>

            {/* Botão único de navegação */}
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen((open) => !open);
                setIsSearchOpen(false);
              }}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Fechar menu Explorar' : `Abrir menu Explorar (seção atual: ${currentSection})`}
              className={`flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold transition-colors sm:gap-2 sm:px-3.5 sm:text-sm ${
                isMenuOpen
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                  : 'border-white/15 bg-white/10 text-gray-100 hover:border-white/30 hover:bg-white/15'
              }`}
            >
              {isMenuOpen ? <X className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /> : <Compass className="h-3.5 w-3.5 shrink-0 text-amber-400 sm:h-4 sm:w-4" />}
              <span className="truncate">Explorar</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/salvos"
              aria-label="Abrir Minha Lista"
              className={`relative flex items-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                location.pathname === '/salvos'
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                  : 'border-white/15 bg-white/10 text-gray-100 hover:border-white/30 hover:bg-white/15'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Salvos</span>
              {savedCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-black text-black">
                  {savedCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => {
                if (location.pathname === '/buscar') {
                  document.querySelector<HTMLInputElement>('[data-search-input]')?.focus();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                setIsSearchOpen((open) => !open);
                setIsMenuOpen(false);
              }}
              aria-label={isSearchOpen ? 'Fechar busca' : 'Buscar filmes e séries'}
              aria-expanded={isSearchOpen}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                isSearchOpen
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                  : 'border-white/15 bg-white/10 text-gray-100 hover:border-white/30 hover:bg-white/15'
              }`}
            >
              {isSearchOpen ? <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
              <span>Buscar</span>
              <kbd className="hidden rounded border border-white/20 bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-gray-300 lg:inline" aria-hidden="true">/</kbd>
            </button>
          </div>
        </div>

        {/* Barra de busca expansível */}
        {isSearchOpen && (
          <form
            className="border-t border-white/10 bg-[#09090B]/98 px-4 py-3 sm:px-6"
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch(new FormData(event.currentTarget));
            }}
          >
            <div className="mx-auto flex w-full max-w-3xl gap-2">
              <input
                ref={searchInputRef}
                name="q"
                type="search"
                placeholder="Buscar título..."
                aria-label="Buscar filmes, séries e animes"
                className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white outline-none placeholder:text-gray-300 focus:border-amber-400"
              />
              <button
                type="submit"
                className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-amber-300"
              >
                Buscar
              </button>
            </div>
          </form>
        )}

        {/* Drawer unificado com todas as seções e gêneros */}
        {isMenuOpen && (
          <nav
            aria-label="Menu principal"
            className="max-h-[75vh] overflow-y-auto border-t border-white/10 bg-[#09090B]/98 py-5 shadow-2xl"
          >
            <div className="app-container space-y-6">
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-400/90">
                  Navegar
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
                  {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon, prefetch }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      onMouseEnter={() => prefetchCatalog(prefetch)}
                      onFocus={() => prefetchCatalog(prefetch)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-bold transition-colors ${
                          isActive
                            ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                            : 'border-white/10 bg-white/5 text-gray-200 hover:border-white/25 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-300">
                  Gêneros
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {GENRES.map((genre) => (
                    <Link
                      key={genre.id}
                      to={`/genero/${genre.id}`}
                      onMouseEnter={() => prefetchCatalog(`genre/${genre.id}`)}
                      onFocus={() => prefetchCatalog(`genre/${genre.id}`)}
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left text-xs font-semibold text-gray-300 transition-colors hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-white"
                    >
                      {genre.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </nav>
        )}
      </header>

      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
