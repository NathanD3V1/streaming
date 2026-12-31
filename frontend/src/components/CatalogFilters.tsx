import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_CATALOG_FILTERS,
  hasActiveCatalogFilters,
  type CatalogFilterState,
  type CatalogSort,
} from '../lib/catalogFilters';

interface CatalogFiltersProps {
  filters: CatalogFilterState;
  onChange: (filters: CatalogFilterState) => void;
}

const selectClass =
  'min-h-11 rounded-full border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-gray-200 outline-none transition-colors hover:bg-white/10 focus:border-amber-400 [&>option]:bg-zinc-900';

export default function CatalogFilters({ filters, onChange }: CatalogFiltersProps) {
  const active = hasActiveCatalogFilters(filters);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2" aria-label="Filtros do catálogo">
      <label className="sr-only" htmlFor="filtro-decada">Década</label>
      <select
        id="filtro-decada"
        value={filters.decade}
        onChange={(event) => onChange({ ...filters, decade: event.target.value })}
        className={selectClass}
      >
        <option value="all">Todas as décadas</option>
        <option value="2020">Anos 2020</option>
        <option value="2010">Anos 2010</option>
        <option value="2000">Anos 2000</option>
        <option value="1990">Anos 1990</option>
        <option value="antes">Antes de 1990</option>
      </select>

      <label className="sr-only" htmlFor="filtro-nota">Nota mínima</label>
      <select
        id="filtro-nota"
        value={filters.minRating}
        onChange={(event) => onChange({ ...filters, minRating: Number(event.target.value) })}
        className={selectClass}
      >
        <option value={0}>Qualquer nota</option>
        <option value={6}>Nota 6+</option>
        <option value={7}>Nota 7+</option>
        <option value={8}>Nota 8+</option>
      </select>

      <label className="sr-only" htmlFor="filtro-ordem">Ordenar por</label>
      <select
        id="filtro-ordem"
        value={filters.sort}
        onChange={(event) => onChange({ ...filters, sort: event.target.value as CatalogSort })}
        className={selectClass}
      >
        <option value="padrao">Ordem padrão</option>
        <option value="nota">Maior nota</option>
        <option value="lancamento">Mais recentes</option>
        <option value="titulo">Título (A–Z)</option>
      </select>

      {active && (
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CATALOG_FILTERS)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-400/20"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Limpar filtros
        </button>
      )}
    </div>
  );
}
