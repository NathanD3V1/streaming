/**
 * Gerencia o histórico de "Continuar Assistindo" via localStorage.
 * Salva informações do título quando o usuário abre o player,
 * permitindo retomar de onde parou.
 */
import type { MediaItem, MediaType } from './tmdb';

export interface WatchHistoryEntry {
  id: number;
  type: MediaType;
  title: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  /** Timestamp do último progresso */
  timestamp: number;
  /** Tempo em segundos onde parou (para fontes diretas) */
  currentTime?: number;
  /** Duração total em segundos (para fontes diretas) */
  duration?: number;
  /** Qual fonte estava usando */
  sourceId?: string;
  /** Temporada (séries) */
  season?: number;
  /** Episódio (séries) */
  episode?: number;
}

const STORAGE_KEY = 'cnpjoto_watch_history';
const MAX_ENTRIES = 20;

function readHistory(): WatchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHistory(entries: WatchHistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // localStorage full or unavailable — silently ignore
  }
}

/**
 * Adiciona ou atualiza uma entrada no histórico.
 * Se o título já existir, atualiza o timestamp e progresso.
 */
export function saveToHistory(entry: Omit<WatchHistoryEntry, 'timestamp'>): void {
  let history = readHistory();

  // Filtra removendo todas as entradas anteriores correspondentes
  // Para séries: remove qualquer episódio da mesma série
  // Para filmes: match exato
  history = history.filter((h) => {
    if (h.id !== entry.id || h.type !== entry.type) return true;
    if (entry.type === 'tv') return false; // Se for a mesma série, remove
    return !(h.season === entry.season && h.episode === entry.episode);
  });

  const newEntry: WatchHistoryEntry = {
    ...entry,
    timestamp: Date.now(),
  };

  // Coloca no início (mais recente primeiro)
  history.unshift(newEntry);

  writeHistory(history);
}

/**
 * Atualiza o progresso de tempo de um título no histórico.
 */
export function updateProgress(
  id: number,
  type: MediaType,
  currentTime: number,
  duration: number,
  season?: number,
  episode?: number,
): void {
  const history = readHistory();
  const entry = history.find(
    (h) =>
      h.id === id &&
      h.type === type &&
      h.season === season &&
      h.episode === episode,
  );

  if (entry) {
    entry.currentTime = currentTime;
    entry.duration = duration;
    entry.timestamp = Date.now();
    writeHistory(history);
  }
}

/**
 * Retorna o histórico de "Continuar Assistindo" ordenado por mais recente.
 * Filtra títulos que já foram concluídos (>= 95% assistido).
 */
export function getWatchHistory(): WatchHistoryEntry[] {
  const history = readHistory().filter((entry) => {
    // Se tem dados de progresso, filtra os que terminaram
    if (entry.duration && entry.currentTime) {
      const progress = entry.currentTime / entry.duration;
      return progress < 0.95; // Remove se assistiu mais de 95%
    }
    // Se não tem dados de progresso (embed), mantém
    return true;
  });

  // Garante que não haja duplicatas de séries (caso tenham ficado no localStorage antes da correção)
  const uniqueHistory: WatchHistoryEntry[] = [];
  const seenSeriesIds = new Set<number>();

  for (const entry of history) {
    if (entry.type === 'tv') {
      if (seenSeriesIds.has(entry.id)) {
        continue;
      }
      seenSeriesIds.add(entry.id);
    }
    uniqueHistory.push(entry);
  }

  return uniqueHistory;
}

/**
 * Remove uma entrada específica do histórico.
 */
export function removeFromHistory(
  id: number,
  type: MediaType,
  season?: number,
  episode?: number,
): void {
  const history = readHistory().filter(
    (h) =>
      !(h.id === id && h.type === type && h.season === season && h.episode === episode),
  );
  writeHistory(history);
}

/**
 * Limpa todo o histórico.
 */
export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Converte uma WatchHistoryEntry em um MediaItem para exibir no MediaCard.
 */
export function historyToMediaItem(entry: WatchHistoryEntry): MediaItem {
  return {
    id: entry.id,
    ...(entry.type === 'tv'
      ? { name: entry.title }
      : { title: entry.title }),
    poster_path: entry.poster_path,
    backdrop_path: entry.backdrop_path,
    vote_average: entry.vote_average,
    release_date: entry.release_date,
    first_air_date: entry.first_air_date,
    media_type: entry.type,
  };
}

/**
 * Calcula a porcentagem de progresso para a barra visual.
 */
export function getProgressPercent(entry: WatchHistoryEntry): number | null {
  if (!entry.duration || !entry.currentTime) return null;
  return Math.min(Math.round((entry.currentTime / entry.duration) * 100), 100);
}
