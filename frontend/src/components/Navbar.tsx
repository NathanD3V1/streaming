import { Bell, Menu, Search, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const mobileSearchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (isSearchOpen) mobileSearchInput.current?.focus();
  }, [isSearchOpen]);

  const handleSearch = (formData: FormData) => {
    const query = String(formData.get('q') ?? '').trim();
    if (query) navigate(`/buscar?q=${encodeURIComponent(query)}`);
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `transition-colors hover:text-white ${isActive ? 'text-white' : 'text-gray-300'}`;

  return (
    <header className="fixed top-0 w-full z-50 glass-nav transition-all duration-300">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-2xl font-black tracking-tighter">
            <span className="text-white">CNPJOTO</span>
            <span className="text-neon-blue">.</span>
          </Link>
          
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <NavLink to="/" end className={navClass}>Início</NavLink>
            <NavLink to="/filmes" className={navClass}>Filmes</NavLink>
            <NavLink to="/series" className={navClass}>Séries</NavLink>
            <NavLink to="/em-alta" className={navClass}>Em Alta</NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-6">
          <form className="relative hidden sm:block" onSubmit={(event) => {
            event.preventDefault();
            handleSearch(new FormData(event.currentTarget));
          }}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
            <input 
              name="q"
              type="text" 
              placeholder="Buscar filmes, séries..." 
              aria-label="Buscar filmes e séries"
              className="bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-neon-purple/50 focus:border-transparent w-64 transition-all placeholder:text-gray-500"
            />
          </form>
          
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen((isOpen) => !isOpen);
              setIsMenuOpen(false);
            }}
            aria-label={isSearchOpen ? 'Fechar busca' : 'Abrir busca'}
            aria-expanded={isSearchOpen}
            className="text-gray-300 hover:text-white transition-colors sm:hidden"
          >
            <Search className="w-5 h-5" />
          </button>
          
          <button className="text-gray-300 hover:text-white transition-colors hidden sm:block">
            <Bell className="w-5 h-5" />
          </button>

          <a
            href="https://github.com/NathanD3V1"
            target="_blank"
            rel="noreferrer"
            aria-label="Abrir GitHub de NathanD3V1"
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-neon-purple to-neon-blue p-[2px]"
          >
            <div className="w-full h-full bg-dark-bg rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
          </a>
          
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen((isOpen) => !isOpen);
              setIsSearchOpen(false);
            }}
            aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            className="md:hidden text-gray-300 hover:text-white"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {isSearchOpen && (
        <form
          className="border-t border-white/10 bg-dark-bg/95 px-4 py-3 sm:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch(new FormData(event.currentTarget));
          }}
        >
          <label className="sr-only" htmlFor="mobile-search">Buscar filmes e séries</label>
          <div className="flex gap-2">
            <input
              ref={mobileSearchInput}
              id="mobile-search"
              name="q"
              type="search"
              placeholder="Buscar filmes, séries..."
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-gray-500 focus:border-neon-purple focus:ring-2 focus:ring-neon-purple/50"
            />
            <button type="submit" className="rounded-full bg-neon-purple px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-neon-purple/80">Buscar</button>
          </div>
        </form>
      )}

      {isMenuOpen && (
        <nav id="mobile-navigation" aria-label="Navegação principal" className="border-t border-white/10 bg-dark-bg/95 px-4 py-3 md:hidden">
          <div className="container mx-auto grid gap-1">
            <NavLink to="/" end className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-neon-purple/20 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}>Início</NavLink>
            <NavLink to="/filmes" className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-neon-purple/20 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}>Filmes</NavLink>
            <NavLink to="/series" className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-neon-purple/20 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}>Séries</NavLink>
            <NavLink to="/em-alta" className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-neon-purple/20 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}>Em alta</NavLink>
          </div>
        </nav>
      )}
    </header>
  );
}
