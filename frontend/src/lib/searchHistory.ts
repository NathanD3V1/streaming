/** Buscas recentes, guardadas só no navegador. */

const STORAGE_KEY = 'cnpjoto_recent_searches';
const MAX_ENTRIES = 8;
export const SEARCH_HISTORY_EVENT = 'cnpjoto-search-history-change';

function notify() {
  window.dispatchEvent(new Event(SEARCH_HISTORY_EVENT));
}

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string): void {
  const trimmed = term.trim();
  if (!trimmed) return;
  const rest = getRecentSearches().filter(
    (entry) => entry.toLowerCase() !== trimmed.toLowerCase(),
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([trimmed, ...rest].slice(0, MAX_ENTRIES)));
  } catch {
    // ignora
  }
  notify();
}

export function removeRecentSearch(term: string): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(getRecentSearches().filter((entry) => entry !== term)),
    );
  } catch {
    // ignora
  }
  notify();
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora
  }
  notify();
}
