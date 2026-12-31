import { Link, useLocation } from 'react-router-dom';

const FOOTER_LINKS = [
  { to: '/', label: 'Início' },
  { to: '/filmes', label: 'Filmes' },
  { to: '/series', label: 'Séries' },
  { to: '/animes', label: 'Animes' },
  { to: '/em-alta', label: 'Em Alta' },
  { to: '/salvos', label: 'Minha Lista' },
  { to: '/buscar', label: 'Buscar' },
] as const;

export default function Footer() {
  const location = useLocation();
  if (location.pathname.startsWith('/player/')) return null;

  return (
    <footer className="mt-4 border-t border-white/10 bg-black/40">
      <div className="app-container flex flex-col gap-6 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Link to="/" className="inline-flex items-center gap-2" aria-label="CNPJOTO Início">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-black text-base font-black text-amber-400">
              C
            </span>
            <span className="text-xl font-black tracking-tight text-white">
              CNPJOTO<span className="text-amber-400">.</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-gray-400">
            Catálogo pessoal de filmes, séries e animes, feito como projeto de estudo e diversão.
          </p>
        </div>

        <nav aria-label="Navegação do rodapé">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-amber-400/90">Navegar</p>
          <ul className="grid grid-cols-2 gap-x-10 gap-y-2.5 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
            {FOOTER_LINKS.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="text-sm font-medium text-gray-300 transition-colors hover:text-amber-300"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/5">
        <p className="app-container pb-28 pt-4 text-xs text-gray-500 md:pb-4">
          CNPJOTO — projeto pessoal, sem fins comerciais.
        </p>
      </div>
    </footer>
  );
}
