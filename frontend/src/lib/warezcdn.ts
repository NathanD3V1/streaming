import { apiUrl } from './api';

export const WAREZCDN_BASE_URL = (
  import.meta.env.VITE_WAREZCDN_BASE_URL?.trim() || 'https://warezcdn.click'
).replace(/\/$/, '');

export const WAREZCDN_IFRAME_ALLOW =
  'autoplay *; encrypted-media *; picture-in-picture *; fullscreen *; clipboard-write *; accelerometer *; gyroscope *; web-share *';

export const WAREZCDN_IFRAME_ATTRS = {
  allow: WAREZCDN_IFRAME_ALLOW,
  allowFullScreen: true,
  webkitallowfullscreen: 'true',
  mozallowfullscreen: 'true',
} as const;

export interface WarezPersonalizationOptions {
  noEpList?: boolean;
  color?: string;
  noLink?: boolean;
  transparent?: boolean;
}

export interface WarezEmbedParams {
  type: 'movie' | 'filme' | 'tv' | 'serie' | 'anime' | 'dorama';
  id: string | number;
  season?: string | number | null;
  episode?: string | number | null;
  personalization?: WarezPersonalizationOptions;
}

/**
 * Monta a URL de incorporação do WarezCDN seguindo o plugin oficial e
 * normalizando barras duplicadas e hashes de personalização.
 */
export function buildWarezCdnEmbedUrl({
  type,
  id,
  season,
  episode,
  personalization,
}: WarezEmbedParams): string {
  const normalizedType = type === 'movie' || type === 'filme' ? 'filme' : 'serie';
  const s = normalizedType === 'filme' ? '' : season ?? '';
  const e = normalizedType === 'filme' ? '' : episode ?? '';
  const raw = `${WAREZCDN_BASE_URL}/${normalizedType}/${id}/${s}/${e}`;
  const cleanUrl = raw.replace(/([^:])(\/{2,})/g, '$1/').replace(/\/+$/, '');

  if (!personalization) return cleanUrl;

  const hashes: string[] = [];
  if (personalization.noEpList) hashes.push('noEpList');
  if (personalization.color) hashes.push(`color:${personalization.color.replace(/^#/, '')}`);
  if (personalization.noLink) hashes.push('noLink');
  if (personalization.transparent) hashes.push('transparent');

  return hashes.length ? `${cleanUrl}#${hashes.join('#')}` : cleanUrl;
}

export function buildWarezCdnChannelUrl(channelId: string): string {
  return `${WAREZCDN_BASE_URL}/canal/${encodeURIComponent(channelId)}`;
}

export interface WarezChannel {
  id: string;
  name: string;
  description?: string;
  logo_url?: string;
  embed_url?: string;
  category?: string;
  is_active?: boolean;
}

export interface WarezEvent {
  id?: string | number;
  slug?: string;
  title?: string;
  name?: string;
  competition?: string;
  sport?: string;
  status?: string;
  start_time?: string;
  page_url?: string;
  play_event_url?: string;
  event_logo?: string;
  competition_logo?: string;
  visual_model?: string;
  channels?: WarezChannel[];
}

export interface WarezGuideChannel {
  id: string;
  displayName: string;
}

export interface WarezGuideProgramme {
  channel: string;
  start: string;
  stop: string;
  title: string;
  desc?: string;
  category?: string;
}

export interface WarezCalendarEntry {
  title: string;
  episode?: string;
  season?: number;
  number?: number;
  air_date?: string;
  type?: number;
  tmdb_id?: string;
  imdb_id?: string;
  poster?: string;
  backdrop?: string;
  status?: string;
}

function toQueryString(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(apiUrl(path), { signal });
  if (!response.ok) {
    throw new Error(`Falha ao consultar ${path} (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function getWarezChannels(
  params: { q?: string; genre?: string; limit?: number } = {},
  signal?: AbortSignal,
) {
  return fetchJson<{ success?: boolean; data?: WarezChannel[]; total?: number }>(
    `/api/warezcdn/canais${toQueryString(params)}`,
    signal,
  );
}

export async function getWarezChannelCategories(signal?: AbortSignal) {
  return fetchJson<{ success?: boolean; data?: unknown[] }>('/api/warezcdn/canais/categorias', signal);
}

export async function getWarezEvents(
  params: { sport?: string; status?: string; q?: string; limit?: number } = {},
  signal?: AbortSignal,
) {
  return fetchJson<{ success?: boolean; data?: WarezEvent[]; total?: number }>(
    `/api/warezcdn/eventos${toQueryString(params)}`,
    signal,
  );
}

export async function getWarezEventCategories(signal?: AbortSignal) {
  return fetchJson<{ success?: boolean; data?: unknown[] }>('/api/warezcdn/eventos/categorias', signal);
}

export async function getWarezGuide(channel?: string, signal?: AbortSignal) {
  return fetchJson<{
    channels: WarezGuideChannel[];
    programmes: WarezGuideProgramme[];
    totalChannels: number;
    totalProgrammes: number;
  }>(`/api/warezcdn/guia.json${toQueryString({ channel })}`, signal);
}

export async function getWarezCalendar(signal?: AbortSignal) {
  return fetchJson<WarezCalendarEntry[]>('/api/warezcdn/calendario', signal);
}

export async function searchWarez(q: string, limit = 20, signal?: AbortSignal) {
  return fetchJson<unknown>(`/api/warezcdn/pesquisa${toQueryString({ q, limit })}`, signal);
}

export async function getWarezLista(
  params: Record<string, string | number | undefined>,
  signal?: AbortSignal,
) {
  return fetchJson<unknown>(`/api/warezcdn/lista${toQueryString(params)}`, signal);
}
