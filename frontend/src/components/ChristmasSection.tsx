import { useEffect, useState } from 'react';
import { ChevronRight, Gift, Snowflake, Sparkles, TreePine } from 'lucide-react';
import { Link } from 'react-router-dom';
import MediaCard from '../components/MediaCard';
import { getCatalog, type MediaItem } from '../lib/tmdb';

/* ───────────────────────────────────────────
 * Seção de Recomendações Natalinas
 * Busca filmes natalinos via TMDB.
 * Se a API não estiver disponível, a seção simplesmente não aparece.
 * ─────────────────────────────────────────── */

export default function ChristmasSection() {
  const [movies, setMovies] = useState<MediaItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    getCatalog('christmas', controller.signal)
      .then((items) => {
        if (items && items.length > 0) {
          setMovies(items.slice(0, 6));
        }
      })
      .catch(() => {
        // Sem API, a seção não aparece — sem fallback com imagens quebradas
      });

    return () => controller.abort();
  }, []);

  // Não renderiza nada se não tiver filmes carregados com sucesso
  if (movies.length === 0) return null;

  return (
    <section className="christmas-section relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-950/30 via-dark-bg to-emerald-950/20 p-6 sm:p-8">
      {/* Sutil decoração festiva de fundo */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
        <Snowflake className="absolute left-[5%] top-[17%] h-5 w-5 text-sky-100/25" />
        <Snowflake className="absolute right-[8%] top-[16%] h-4 w-4 text-sky-100/20" />
        <Gift className="absolute right-[6%] bottom-[10%] h-7 w-7 text-red-300/15" />
        <Snowflake className="absolute left-[25%] bottom-[12%] h-4 w-4 text-sky-100/20" />
      </div>

      <div className="christmas-section__trim" aria-hidden="true" />

      <div className="relative z-10">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-300/20 bg-emerald-400/10 text-emerald-200 shadow-[0_0_24px_rgba(74,222,128,0.12)]">
              <TreePine className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-red-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Curadoria CNPJOTO
              </p>
              <h2 className="text-2xl font-bold text-white">Filmes para entrar no clima de Natal</h2>
              <p className="mt-1 text-sm text-gray-400">
                Escolhas para uma sessão leve, nostálgica e cheia de espírito natalino.
              </p>
            </div>
          </div>
          <Link
            to="/buscar?q=natal"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/20 hover:text-white"
          >
            Ver todos <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto py-2 sm:gap-4">
          {movies.map((item) => (
            <MediaCard key={`xmas-${item.id}`} item={item} christmasPick className="christmas-media-card w-[38vw] min-w-[122px] max-w-[186px] shrink-0 sm:w-[160px] md:w-[178px] lg:w-[190px]" />
          ))}
        </div>

        <Link
          to="/buscar?q=natal"
          className="mt-4 flex sm:hidden items-center justify-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/20 hover:text-white"
        >
          Ver todos os filmes natalinos <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
