// @ts-nocheck
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import WebTorrent from 'webtorrent';
import { fileURLToPath } from 'url';
import { createWarezCdnRouter } from './warezcdn.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') process.loadEnvFile(envPath);
const app = express();
const port = Number(process.env.PORT || 3000);
const tmdbApiKey = process.env.TMDB_API_KEY;
const tmdbBase = 'https://api.themoviedb.org/3';
const catalogPath = process.env.STREAM_CATALOG_PATH || path.resolve(process.cwd(), 'config', 'authorized-streams.json');
const client = new WebTorrent({ path: path.join(os.tmpdir(), 'cnpjoto-authorized-streams') });

app.use(compression());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '100kb' }));

type SourceKind = 'embed' | 'file' | 'torrent';
type Source = { id: string; name: string; kind: SourceKind; url: string; language: string; subtitles?: string[] };
type RegisteredTitle = { tmdbId: number; type: 'movie' | 'tv'; season?: number; episode?: number; rightsConfirmed: boolean; sources: Source[] };

function isSafeUrl(value: unknown) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'magnet:';
  } catch { return false; }
}

function readCatalog(): RegisteredTitle[] {
  if (!fs.existsSync(catalogPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    const entries = Array.isArray(parsed) ? parsed : parsed.titles;
    if (!Array.isArray(entries)) return [];
    return entries.filter((entry) => Number.isInteger(entry?.tmdbId) && (entry.type === 'movie' || entry.type === 'tv') && entry.rightsConfirmed === true && Array.isArray(entry.sources) && entry.sources.every((source: Source) => typeof source.id === 'string' && typeof source.name === 'string' && ['embed', 'file', 'torrent'].includes(source.kind) && typeof source.language === 'string' && isSafeUrl(source.url)));
  } catch (error) {
    console.error('[CATALOGO] Não foi possível ler o catálogo autorizado:', error instanceof Error ? error.message : error);
    return [];
  }
}

function findSource(id: string) {
  for (const title of readCatalog()) {
    const source = title.sources.find((candidate) => candidate.id === id);
    if (source) return { title, source };
  }
  return undefined;
}

const tmdbCache = new Map<string, unknown>();
// IDs de clássicos natalinos no TMDB. A curadoria explícita evita falsos positivos
// do keyword genérico (por exemplo, filmes sem temática de Natal).
const christmasMovieIds = [
  8871,   // O Grinch (2000)
  508965, // Klaus
  771,    // Esqueceram de Mim
  772,    // Esqueceram de Mim 2
  5255,   // O Expresso Polar
  527435, // Crônicas de Natal
  10719,  // Um Duende em Nova York
  17979,  // Os Fantasmas de Scrooge
  9479,   // O Estranho Mundo de Jack
  81005,  // Operação Presente
  582,    // Férias Frustradas de Natal
];

async function proxyTmdb(urlPath: string, query: Record<string, string | number> = {}) {
  if (!tmdbApiKey) throw new Error('TMDB_API_KEY_MISSING');
  const search = new URLSearchParams({ api_key: tmdbApiKey, ...Object.fromEntries(Object.entries(query).map(([key, value]) => [key, String(value)])) });
  const url = `${tmdbBase}${urlPath}?${search}`;
  const cached = tmdbCache.get(url);
  if (cached) return cached;
  const response = await fetch(url);
  const data = await response.json();
  if (response.ok) {
    tmdbCache.set(url, data);
    setTimeout(() => tmdbCache.delete(url), 60 * 60 * 1000).unref();
  }
  return data;
}

app.get('/api/health', (_req, res) => res.json({ ok: true, tmdbConfigured: Boolean(tmdbApiKey), catalogEntries: readCatalog().length }));
app.use('/api/warezcdn', createWarezCdnRouter());
app.get('/api/tmdb/trending/:timeWindow', async (req, res) => res.json(await proxyTmdb(`/trending/all/${req.params.timeWindow}`, { language: 'pt-BR' })));
app.get('/api/tmdb/trending-tv', async (_req, res) => res.json(await proxyTmdb('/trending/tv/week', { language: 'pt-BR' })));
app.get('/api/tmdb/top-rated', async (req, res) => res.json(await proxyTmdb('/movie/top_rated', { language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/now-playing', async (req, res) => res.json(await proxyTmdb('/movie/now_playing', { language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/upcoming', async (req, res) => res.json(await proxyTmdb('/movie/upcoming', { language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/popular-tv', async (req, res) => res.json(await proxyTmdb('/discover/tv', { sort_by: 'popularity.desc', language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/genre/:genreId', async (req, res) => res.json(await proxyTmdb(`/discover/${req.query.type === 'tv' ? 'tv' : 'movie'}`, { with_genres: req.params.genreId, sort_by: 'popularity.desc', language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/discover/:type', async (req, res) => {
  const type = req.params.type === 'tv' ? 'tv' : 'movie';
  const genre = typeof req.query.genre === 'string' ? req.query.genre : '';
  res.json(await proxyTmdb(`/discover/${type}`, {
    ...(genre ? { with_genres: genre } : {}),
    sort_by: 'popularity.desc',
    language: 'pt-BR',
    page: String(req.query.page || 1),
  }));
});
app.get('/api/tmdb/search', async (req, res) => res.json(await proxyTmdb('/search/multi', { language: 'pt-BR', query: String(req.query.q || ''), page: String(req.query.page || 1) })));
app.get('/api/tmdb/movie/:id', async (req, res) => res.json(await proxyTmdb(`/movie/${req.params.id}`, { language: 'pt-BR', append_to_response: 'credits,videos,external_ids,similar,release_dates' })));
app.get('/api/tmdb/tv/:id', async (req, res) => res.json(await proxyTmdb(`/tv/${req.params.id}`, { language: 'pt-BR', append_to_response: 'credits,videos,external_ids,similar,content_ratings' })));
app.get('/api/tmdb/tv/:id/season/:num', async (req, res) => res.json(await proxyTmdb(`/tv/${req.params.id}/season/${req.params.num}`, { language: 'pt-BR' })));
app.get('/api/tmdb/genres', async (_req, res) => res.json(await proxyTmdb('/genre/movie/list', { language: 'pt-BR' })));
app.get('/api/tmdb/genres-tv', async (_req, res) => res.json(await proxyTmdb('/genre/tv/list', { language: 'pt-BR' })));
app.get('/api/tmdb/anime', async (req, res) => res.json(await proxyTmdb('/discover/tv', { with_genres: String(req.query.genres || '16'), with_origin_country: 'JP', sort_by: 'popularity.desc', language: 'pt-BR', page: String(req.query.page || 1) })));
app.get('/api/tmdb/christmas', async (_req, res) => {
  try {
    const movies = await Promise.all(
      christmasMovieIds.map((id) => proxyTmdb(`/movie/${id}`, { language: 'pt-BR' }))
    );
    const validMovies = movies.filter((movie: any) => movie?.id && movie?.title && movie?.poster_path && movie?.success !== false);
    if (validMovies.length) return res.json({ page: 1, results: validMovies, total_pages: 1, total_results: validMovies.length });

    return res.json(await proxyTmdb('/search/movie', { query: 'Christmas', language: 'en-US' }));
  } catch {
    try {
      return res.json(await proxyTmdb('/search/movie', { query: 'Christmas', language: 'en-US' }));
    } catch {
      return res.json({ results: [] });
    }
  }
});

app.get('/api/playback/:type/:tmdbId', (req, res) => {
  const type = req.params.type;
  const tmdbId = Number(req.params.tmdbId);
  const season = req.query.season === undefined ? undefined : Number(req.query.season);
  const episode = req.query.episode === undefined ? undefined : Number(req.query.episode);
  if (!Number.isInteger(tmdbId) || !['movie', 'tv'].includes(type)) return res.status(400).json({ error: 'Identificador de título inválido.' });
  if (type === 'tv' && (!Number.isInteger(season) || !Number.isInteger(episode))) return res.status(400).json({ error: 'Informe temporada e episódio.' });
  const title = readCatalog().find((entry) => entry.tmdbId === tmdbId && entry.type === type && (type === 'movie' || (entry.season === season && entry.episode === episode)));
  if (!title) return res.status(404).json({ error: 'Este título ainda não possui uma fonte autorizada cadastrada.' });
  const sources = title.sources.map((source) => ({ id: source.id, name: source.name, kind: source.kind, language: source.language, subtitles: source.subtitles || [], url: source.kind === 'torrent' ? `/api/authorized-stream/${encodeURIComponent(source.id)}` : source.url }));
  res.json({ sources });
});

function videoFile(torrent: any) {
  const playable = torrent.files.filter((file: any) => /\.(mp4|m4v|webm|mov)$/i.test(file.name));
  return (playable.length ? playable : torrent.files).reduce((largest: any, file: any) => largest.length >= file.length ? largest : file);
}

function streamTorrent(torrent: any, req: express.Request, res: express.Response) {
  const file = videoFile(torrent);
  if (!file) return res.status(404).send('Nenhum arquivo reproduzível foi encontrado nesta fonte.');
  const size = file.length;
  const range = req.headers.range;
  const extension = path.extname(file.name).toLowerCase();
  const mime = extension === '.webm' ? 'video/webm' : extension === '.mov' ? 'video/quicktime' : 'video/mp4';
  if (!range) {
    res.writeHead(200, { 'Content-Length': size, 'Content-Type': mime, 'Accept-Ranges': 'bytes' });
    return file.createReadStream().pipe(res);
  }
  const [from, to] = range.replace('bytes=', '').split('-');
  const start = Number(from);
  const end = Math.min(to ? Number(to) : size - 1, size - 1);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) return res.status(416).end();
  res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Content-Type': mime });
  const stream = file.createReadStream({ start, end });
  req.on('close', () => stream.destroy());
  stream.pipe(res);
}

app.get('/api/authorized-stream/:sourceId', (req, res) => {
  const result = findSource(req.params.sourceId);
  if (!result || result.source.kind !== 'torrent' || !result.title.rightsConfirmed) return res.status(404).send('Fonte autorizada não encontrada.');
  const { source } = result;
  const existing = client.torrents.find((torrent: any) => torrent.magnetURI === source.url);
  const timeout = setTimeout(() => { if (!res.headersSent) res.status(504).send('A fonte autorizada não respondeu a tempo.'); }, 90_000);
  const onReady = (torrent: any) => { clearTimeout(timeout); if (!res.headersSent) streamTorrent(torrent, req, res); };
  const onError = (error: Error) => { clearTimeout(timeout); if (!res.headersSent) res.status(502).send(`Não foi possível abrir a fonte: ${error.message}`); };
  if (existing?.ready) return onReady(existing);
  if (existing) {
    existing.once('ready', () => onReady(existing));
    existing.once('error', onError);
  } else {
    const torrent = client.add(source.url, { strategy: 'sequential' }, onReady);
    torrent.once('error', onError);
  }
  req.on('close', () => clearTimeout(timeout));
});

const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
}

app.listen(port, () => console.log(`Streaming autorizado disponível em http://localhost:${port}`));

// trigger restart
