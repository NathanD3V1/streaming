import { getTitle, getYear, type MediaItem } from './tmdb';

/**
 * Filtros client-side do catálogo (década, nota mínima e ordenação).
 * A API do catálogo é paginada e não aceita esses critérios, então eles
 * valem sobre os itens já carregados na página atual — a tela avisa isso.
 * Os valores vivem na URL (decada/nota/ordem) para o link ser compartilhável.
 */

export type CatalogSort = 'padrao' | 'nota' | 'lancamento' | 'titulo';

export interface CatalogFilterState {
  decade: string; // 'all' | '2020' | '2010' | '2000' | '1990' | 'antes'
  minRating: number; // 0 = sem filtro
  sort: CatalogSort;
}

export const DEFAULT_CATALOG_FILTERS: CatalogFilterState = {
  decade: 'all',
  minRating: 0,
  sort: 'padrao',
};

export function readCatalogFilters(params: URLSearchParams): CatalogFilterState {
  const decade = params.get('decada') ?? 'all';
  const minRating = Number(params.get('nota')) || 0;
  const sortParam = params.get('ordem');
  const sort: CatalogSort =
    sortParam === 'nota' || sortParam === 'lancamento' || sortParam === 'titulo'
      ? sortParam
      : 'padrao';
  return {
    decade: ['2020', '2010', '2000', '1990', 'antes'].includes(decade) ? decade : 'all',
    minRating: [6, 7, 8].includes(minRating) ? minRating : 0,
    sort,
  };
}

export function writeCatalogFilters(params: URLSearchParams, filters: CatalogFilterState) {
  if (filters.decade !== 'all') params.set('decada', filters.decade);
  else params.delete('decada');
  if (filters.minRating > 0) params.set('nota', String(filters.minRating));
  else params.delete('nota');
  if (filters.sort !== 'padrao') params.set('ordem', filters.sort);
  else params.delete('ordem');
}

export function hasActiveCatalogFilters(filters: CatalogFilterState): boolean {
  return filters.decade !== 'all' || filters.minRating > 0 || filters.sort !== 'padrao';
}

function matchesDecade(item: MediaItem, decade: string): boolean {
  if (decade === 'all') return true;
  const year = Number(getYear(item));
  if (!year) return false;
  if (decade === 'antes') return year < 1990;
  const start = Number(decade);
  return year >= start && year < start + 10;
}

export function applyCatalogFilters(items: MediaItem[], filters: CatalogFilterState): MediaItem[] {
  const filtered = items.filter(
    (item) =>
      matchesDecade(item, filters.decade) &&
      (filters.minRating === 0 || (item.vote_average ?? 0) >= filters.minRating),
  );
  if (filters.sort === 'padrao') return filtered;
  return filtered.slice().sort((a, b) => {
    if (filters.sort === 'nota') return (b.vote_average ?? 0) - (a.vote_average ?? 0);
    if (filters.sort === 'lancamento') {
      const dateA = a.release_date || a.first_air_date || '';
      const dateB = b.release_date || b.first_air_date || '';
      return dateB.localeCompare(dateA);
    }
    return getTitle(a).localeCompare(getTitle(b), 'pt-BR');
  });
}

