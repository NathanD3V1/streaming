import express from 'express';
import cors from 'cors';
import compression from 'compression';
import WebTorrent from 'webtorrent';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const client = new WebTorrent({ path: os.tmpdir() + '/cnpjoto-torrents' });
const PORT = 3000;

app.use(compression());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const downloadsDir = path.join(__dirname, 'downloads');
if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir, { recursive: true });
}

const TMDB_API_KEY = 'd955f2b0eb2723bcf8eca1fb90364a64';
const TMDB_BASE = 'https://api.themoviedb.org/3';

const TRACKERS_ARRAY = [
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://tracker.torrent.eu.org:451/announce',
    'udp://tracker.cyberia.is:6969/announce',
    'udp://tracker.coppersurfer.tk:6969/announce',
    'udp://exodus.desync.com:6969/announce',
    'udp://explodie.org:6969/announce',
    'udp://open.demonii.com:1337/announce',
    'udp://tracker.internetwarriors.net:1337/announce',
    'udp://tracker.openbittorrent.com:80',
    'wss://tracker.btorrent.xyz',
    'wss://tracker.openwebtorrent.com',
    'wss://tracker.fastcast.nz',
    'udp://tracker.leechers-paradise.org:6969/announce',
    'udp://tracker.tiny-vps.com:6969/announce',
    'udp://9.rarbg.com:2810/announce',
    'udp://p4p.arenabg.com:1337/announce'
];
const TRACKERS = TRACKERS_ARRAY.map(tr => `&tr=${encodeURIComponent(tr)}`).join('');

const tmdbCache = new Map();
async function proxyTmdb(urlPath, queryParams = {}) {
    const queryStr = new URLSearchParams({ api_key: TMDB_API_KEY, ...queryParams }).toString();
    const fullUrl = `${TMDB_BASE}${urlPath}?${queryStr}`;
    
    if (tmdbCache.has(fullUrl)) {
        return tmdbCache.get(fullUrl);
    }
    
    try {
        const res = await fetch(fullUrl);
        const data = await res.json();
        
        if (res.ok) {
            tmdbCache.set(fullUrl, data);
            setTimeout(() => tmdbCache.delete(fullUrl), 60 * 60 * 1000); // 1 hora
        }
        return data;
    } catch (e) {
        console.error("Erro no TMDB Proxy:", e);
        return { error: true };
    }
}

app.get('/api/tmdb/trending/:timeWindow', async (req, res) => res.json(await proxyTmdb(`/trending/all/${req.params.timeWindow}`, { language: 'pt-BR' })));
app.get('/api/tmdb/trending-tv', async (req, res) => res.json(await proxyTmdb(`/trending/tv/week`, { language: 'pt-BR' })));
app.get('/api/tmdb/top-rated', async (req, res) => res.json(await proxyTmdb(`/movie/top_rated`, { language: 'pt-BR', page: req.query.page || 1 })));
app.get('/api/tmdb/now-playing', async (req, res) => res.json(await proxyTmdb(`/movie/now_playing`, { language: 'pt-BR', page: req.query.page || 1 })));
app.get('/api/tmdb/upcoming', async (req, res) => res.json(await proxyTmdb(`/movie/upcoming`, { language: 'pt-BR', page: req.query.page || 1 })));
app.get('/api/tmdb/popular-tv', async (req, res) => res.json(await proxyTmdb(`/discover/tv`, { sort_by: 'popularity.desc', language: 'pt-BR', page: req.query.page || 1 })));
app.get('/api/tmdb/genre/:genreId', async (req, res) => res.json(await proxyTmdb(`/discover/${req.query.type || 'movie'}`, { with_genres: req.params.genreId, sort_by: 'popularity.desc', language: 'pt-BR', page: req.query.page || 1 })));
app.get('/api/tmdb/search', async (req, res) => res.json(await proxyTmdb(`/search/multi`, { language: 'pt-BR', query: req.query.q, page: req.query.page || 1 })));
app.get('/api/tmdb/movie/:id', async (req, res) => res.json(await proxyTmdb(`/movie/${req.params.id}`, { language: 'pt-BR', append_to_response: 'credits,videos,external_ids,similar' })));
app.get('/api/tmdb/tv/:id', async (req, res) => res.json(await proxyTmdb(`/tv/${req.params.id}`, { language: 'pt-BR', append_to_response: 'credits,videos,external_ids,similar' })));
app.get('/api/tmdb/tv/:id/season/:num', async (req, res) => res.json(await proxyTmdb(`/tv/${req.params.id}/season/${req.params.num}`, { language: 'pt-BR' })));

// =============================================
// EMBED SOURCES (método primário - instantâneo)
// =============================================
const EMBED_PROVIDERS = [
    {
        name: 'WarezCDN (PT-BR)',
        movieUrl: (imdbId) => `https://embed.warezcdn.net/filme/${imdbId}`,
        tvUrl: (imdbId, s, e) => `https://embed.warezcdn.net/serie/${imdbId}/${s}/${e}`,
    },
    {
        name: 'VidSrc (Global)',
        movieUrl: (imdbId) => `https://vidsrc.in/embed/movie/${imdbId}`,
        tvUrl: (imdbId, s, e) => `https://vidsrc.in/embed/tv/${imdbId}/${s}/${e}`,
    },
    {
        name: '2Embed (Global)',
        movieUrl: (imdbId) => `https://www.2embed.cc/embed/${imdbId}`,
        tvUrl: (imdbId, s, e) => `https://www.2embed.cc/embedtv/${imdbId}&s=${s}&e=${e}`,
    },
    {
        name: '2Embed.skin (Global)',
        movieUrl: (imdbId) => `https://www.2embed.skin/embed/${imdbId}`,
        tvUrl: (imdbId, s, e) => `https://www.2embed.skin/embedtv/${imdbId}&s=${s}&e=${e}`,
    },
];

app.get('/api/embed/movie/:tmdbId', async (req, res) => {
    try {
        const tmdbId = req.params.tmdbId;
        let tmdbData = await proxyTmdb(`/movie/${tmdbId}`, { language: 'pt-BR' });
        let imdbId = tmdbData?.imdb_id;
        if (!imdbId) {
            const extIds = await proxyTmdb(`/movie/${tmdbId}/external_ids`);
            imdbId = extIds?.imdb_id;
        }
        if (!imdbId) return res.status(404).json({ error: 'IMDB ID não encontrado' });

        const embeds = EMBED_PROVIDERS.map(p => ({
            name: p.name,
            url: p.movieUrl(imdbId),
        }));
        res.json({ imdbId, embeds });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/embed/tv/:tmdbId/:season/:episode', async (req, res) => {
    try {
        const { tmdbId, season, episode } = req.params;
        const extIds = await proxyTmdb(`/tv/${tmdbId}/external_ids`);
        const imdbId = extIds?.imdb_id;
        if (!imdbId) return res.status(404).json({ error: 'IMDB ID não encontrado' });

        const embeds = EMBED_PROVIDERS.map(p => ({
            name: p.name,
            url: p.tvUrl(imdbId, season, episode),
        }));
        res.json({ imdbId, embeds });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

async function injectTorrent(client, hash, magnetURI, req, res, isDownload = false) {
    if (client.torrents.length > 20) {
        for (let t of client.torrents) {
            if (t.infoHash && t.infoHash.toLowerCase() !== hash.toLowerCase()) {
                console.log(`[CLEANUP] Limite atingido. Destruindo torrent inativo: ${t.name}`);
                t.destroy();
                break;
            }
        }
    }

    const existing = client.torrents.find(t => t.infoHash && t.infoHash.toLowerCase() === hash.toLowerCase());
    if (existing) {
        if (!isDownload) {
            if (existing.ready) {
                handleTorrent(existing, req, res);
            } else {
                const readyTimeout = setTimeout(() => {
                    if (!res.headersSent) {
                        console.log(`[TIMEOUT] Torrent existente não ficou pronto a tempo: ${hash}`);
                        res.status(504).send('Timeout: torrent não conseguiu conectar. Tente novamente.');
                    }
                }, 180000);
                existing.on('ready', () => {
                    clearTimeout(readyTimeout);
                    if (!res.headersSent) handleTorrent(existing, req, res);
                });
                existing.on('error', (err) => {
                    clearTimeout(readyTimeout);
                    if (!res.headersSent) res.status(500).send('Erro no torrent: ' + err.message);
                });
            }
        }
        return existing;
    }

    let responded = false;
    const startStreaming = (torrent) => {
        if (!isDownload && !responded && !res.headersSent) {
            responded = true;
            console.log(`[PLAY] Torrent pronto! ${torrent.files.length} arquivos`);
            handleTorrent(torrent, req, res);
        }
    };

    const addOptions = { announce: TRACKERS_ARRAY, strategy: 'sequential', path: isDownload ? downloadsDir : undefined };

    // Set a timeout so we don't hang forever waiting for peers/metadata
    let torrentTimeout;
    if (!isDownload) {
        torrentTimeout = setTimeout(() => {
            if (!responded && !res.headersSent) {
                responded = true;
                console.log(`[TIMEOUT] Torrent não ficou pronto em 180s: ${hash}`);
                res.status(504).send('Timeout: não foi possível conectar ao torrent. Sem seeders ou rede lenta.');
            }
        }, 180000);
    }

    const onReady = (torrent) => {
        if (torrentTimeout) clearTimeout(torrentTimeout);
        startStreaming(torrent);
    };

    const onError = (err) => {
        if (torrentTimeout) clearTimeout(torrentTimeout);
        console.error(`[TORRENT ERROR] ${err.message}`);
        if (!isDownload && !responded && !res.headersSent) {
            responded = true;
            res.status(500).send('Erro ao carregar torrent: ' + err.message);
        }
    };

    try {
        let buffer = null;
        const cacheUrls = [
            `https://torrents.csv.zone/torrent/${hash}`,
            `https://btcache.me/torrent/${hash}`,
            `https://itorrents.org/torrent/${hash}.torrent`,
            `https://watercache.nanobyte.dev/torrent/${hash}.torrent`
        ];

        for (let url of cacheUrls) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 3000);
                const reqFast = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: controller.signal });
                clearTimeout(timeoutId);
                
                if (reqFast.ok) {
                    const arrBuf = await reqFast.arrayBuffer();
                    buffer = Buffer.from(arrBuf);
                    break;
                }
            } catch(e) {}
        }

        if (buffer) {
            const torrent = client.add(buffer, addOptions, onReady);
            torrent.on('error', onError);
        } else {
            throw new Error(`Todos os caches falharam.`);
        }
    } catch (e) {
        const torrent = client.add(magnetURI, addOptions, onReady);
        torrent.on('error', onError);
    }
    
    return client.get(hash) || client.torrents[client.torrents.length - 1];
}

async function findBestTorrent(imdbId, type, sStr, eStr, quality, langPref) {
    let tPtUrl, bPtUrl;
    if (type === 'tv') {
        tPtUrl = `https://torrentio.strem.fun/language=portuguese/stream/series/${imdbId}:${sStr}:${eStr}.json`;
        bPtUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/series/${imdbId}:${sStr}:${eStr}.json`;
    } else {
        tPtUrl = `https://torrentio.strem.fun/language=portuguese/stream/movie/${imdbId}.json`;
        bPtUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/movie/${imdbId}.json`;
    }

    let allStreams = [];

    const fetchJson = async (url) => { try { const r = await fetch(url); return await r.json(); } catch(e) { return null; } };

    let results = await Promise.allSettled([ fetchJson(tPtUrl), fetchJson(bPtUrl) ]);
    if (results[0].status === 'fulfilled' && results[0].value?.streams) allStreams.push(...results[0].value.streams);
    if (results[1].status === 'fulfilled' && results[1].value?.streams) allStreams.push(...results[1].value.streams);

    if (allStreams.length === 0 || langPref === 'sub' || langPref === 'any') {
        let tAnyUrl, mAnyUrl;
        if (type === 'tv') {
            tAnyUrl = `https://torrentio.strem.fun/stream/series/${imdbId}:${sStr}:${eStr}.json`;
            mAnyUrl = `https://mediafusion.elfhosted.com/stream/series/${imdbId}:${sStr}:${eStr}.json`;
        } else {
            tAnyUrl = `https://torrentio.strem.fun/stream/movie/${imdbId}.json`;
            mAnyUrl = `https://mediafusion.elfhosted.com/stream/movie/${imdbId}.json`;
        }
        
        let fallbackResults = await Promise.allSettled([ fetchJson(tAnyUrl), fetchJson(mAnyUrl) ]);
        if (fallbackResults[0].status === 'fulfilled' && fallbackResults[0].value?.streams) allStreams.push(...fallbackResults[0].value.streams);
        if (fallbackResults[1].status === 'fulfilled' && fallbackResults[1].value?.streams) allStreams.push(...fallbackResults[1].value.streams);
    }

    if (allStreams.length === 0) return null;

    const getSeeders = (s) => {
        const match = (s.title || '').match(/👤\s*(\d+)/);
        return match ? parseInt(match[1]) : 0;
    };

    const isCompatible = (t) => {
        const n = (t.behaviorHints?.filename || t.title || '').toLowerCase();
        return !n.includes('x265') && !n.includes('hevc') && !n.includes('h265') && !n.includes('.avi') && !n.includes('dvdrip');
    };

    const getLangPriority = (s) => {
        const title = (s.title || '').toLowerCase();
        if (title.includes('dublado')) return 4;
        if (title.includes('dual')) return 3;
        if (title.includes('legendado') || title.includes('sub')) return 2;
        return 1;
    };

    allStreams.sort((a, b) => {
        const langA = getLangPriority(a), langB = getLangPriority(b);
        if (langPref === 'dub' && langA !== langB) return langB - langA;
        if (langPref === 'sub' && langA !== langB) {
            if (langA === 2) return -1;
            if (langB === 2) return 1;
        }
        const seedA = getSeeders(a), seedB = getSeeders(b);
        if (seedA !== seedB) return seedB - seedA;
        const compA = isCompatible(a) ? 1 : 0, compB = isCompatible(b) ? 1 : 0;
        return compB - compA;
    });

    const prefQuality = quality || 'any';
    let best;
    if (prefQuality !== 'any') best = allStreams.find(s => (s.name||'').includes(prefQuality) && isCompatible(s) && getSeeders(s) > 0);
    if (!best) best = allStreams.find(s => (s.name||'').includes('1080p') && isCompatible(s) && getSeeders(s) > 0);
    if (!best) best = allStreams.find(s => (s.name||'').includes('720p') && isCompatible(s) && getSeeders(s) > 0);
    if (!best) best = allStreams.find(s => isCompatible(s) && getSeeders(s) > 0);
    if (!best) best = allStreams.find(s => getSeeders(s) > 0);
    if (!best) best = allStreams[0];

    if (best) {
        best.audioLang = getLangPriority(best) >= 3 ? 'dub' : (getLangPriority(best) === 2 ? 'sub' : 'any');
    }
    return best;
}

const availabilityCache = new Map();

async function checkItemAvailability(type, tmdbId) {
    const cacheKey = `${type}-${tmdbId}`;
    if (availabilityCache.has(cacheKey)) return availabilityCache.get(cacheKey);

    try {
        let imdbId;
        const tmdbUrl = type === 'tv' 
            ? `${TMDB_BASE}/tv/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`
            : `${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}&language=pt-BR`;
        
        let tmdbRes = await fetch(tmdbUrl);
        let tmdbData = await tmdbRes.json();
        
        imdbId = tmdbData.imdb_id;
        if (!imdbId && type === 'movie') {
            const extIds = await fetch(`${TMDB_BASE}/movie/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r=>r.json());
            imdbId = extIds.imdb_id;
        }

        if (!imdbId) return { available: false, dubbed: false, error: true };

        const sStr = type === 'tv' ? 1 : undefined;
        const eStr = type === 'tv' ? 1 : undefined;
        
        const best = await findBestTorrent(imdbId, type, sStr, eStr, 'any', 'dub');

        if (!best) {
            const result = { available: false, dubbed: false };
            availabilityCache.set(cacheKey, result);
            return result;
        }

        const isDubbed = best.audioLang === 'dub';
        const result = { available: true, dubbed: isDubbed };
        availabilityCache.set(cacheKey, result);
        setTimeout(() => availabilityCache.delete(cacheKey), 1000 * 60 * 30);
        return result;
    } catch (error) {
        return { available: false, dubbed: false, error: true };
    }
}

app.get('/api/check-availability/:type/:tmdbId', async (req, res) => {
    const result = await checkItemAvailability(req.params.type, req.params.tmdbId);
    res.json(result);
});

app.post('/api/check-availability-batch', async (req, res) => {
    const items = req.body.items || [];
    const limit = 5;
    
    async function limitConcurrency(tasks, limit) {
        const results = [];
        const executing = [];
        for (const task of tasks) {
            const p = Promise.resolve().then(() => task());
            results.push(p);
            if (limit <= tasks.length) {
                const e = p.then(() => executing.splice(executing.indexOf(e), 1));
                executing.push(e);
                if (executing.length >= limit) {
                    await Promise.race(executing);
                }
            }
        }
        return Promise.all(results);
    }

    const tasks = items.map(item => () => checkItemAvailability(item.type, item.tmdbId).then(res => ({ ...item, ...res })));
    const results = await limitConcurrency(tasks, limit);
    res.json(results);
});

app.get('/play/:tmdbId', async (req, res) => {
    const tmdbId = req.params.tmdbId;
    const langPref = req.query.lang || 'dub';
    
    try {
        let tmdbRes = await fetch(`${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}&language=pt-BR`);
        if (!tmdbRes.ok) return res.status(502).send('Falha ao obter metadados do filme.');
        
        let tmdbData = await tmdbRes.json();
        let imdbId = tmdbData.imdb_id;
        if (!imdbId) {
            const extIds = await fetch(`${TMDB_BASE}/movie/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r=>r.json());
            imdbId = extIds.imdb_id;
        }

        if (!imdbId) return res.status(404).send('Filme não possui IMDB ID.');

        const best = await findBestTorrent(imdbId, 'movie', null, null, req.query.quality, langPref);

        if (!best) return res.status(404).send('Nenhum torrent compatível encontrado.');

        res.setHeader('X-Audio-Language', best.audioLang);

        const hash = best.infoHash;
        const filename = best.behaviorHints?.filename || "Filme.mkv";
        let bestTrackers = TRACKERS;
        if (best.sources && best.sources.length > 0) {
            const extraTr = best.sources.filter(src => src.startsWith('tracker:')).map(src => `&tr=${encodeURIComponent(src.replace('tracker:', ''))}`).join('');
            bestTrackers += extraTr;
        }

        const magnetURI = `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(filename)}${bestTrackers}`;
        await injectTorrent(client, hash, magnetURI, req, res);

    } catch (err) {
        res.status(500).send('Erro interno ao invocar addons.');
    }
});

app.get('/play-series', async (req, res) => {
    const { seriesName, season, episode, quality } = req.query;
    const langPref = req.query.lang || 'dub';
    
    if (!seriesName || !season || !episode) return res.status(400).send('Faltam parâmetros da série.');

    try {
        const cleanSeriesName = seriesName.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const tmdbSearch = await fetch(`${TMDB_BASE}/search/tv?api_key=${TMDB_API_KEY}&language=pt-BR&query=${encodeURIComponent(cleanSeriesName)}`);
        const searchData = await tmdbSearch.json();
        let tmdbId = searchData.results[0]?.id;
        
        let imdbId;
        if (tmdbId) {
            const extIds = await fetch(`${TMDB_BASE}/tv/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r => r.json());
            imdbId = extIds.imdb_id;
        }

        if (!imdbId) return res.status(404).send('Série não mapeada no IMDB.');

        const sStr = parseInt(season);
        const eStr = parseInt(episode);

        const best = await findBestTorrent(imdbId, 'tv', sStr, eStr, quality, langPref);

        if (!best) return res.status(404).send('Nenhum torrent compatível encontrado.');

        res.setHeader('X-Audio-Language', best.audioLang);

        const hash = best.infoHash;
        const filename = best.behaviorHints?.filename || "Episodio.mkv";
        let bestTrackers = TRACKERS;
        if (best.sources && best.sources.length > 0) {
            const extraTr = best.sources.filter(src => src.startsWith('tracker:')).map(src => `&tr=${encodeURIComponent(src.replace('tracker:', ''))}`).join('');
            bestTrackers += extraTr;
        }

        const magnetURI = `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(filename)}${bestTrackers}`;
        await injectTorrent(client, hash, magnetURI, req, res);

    } catch (err) {
        res.status(500).send('Erro interno ao invocar addons de séries.');
    }
});

app.get('/stream', (req, res) => {
    const magnet = req.query.magnet;
    if (!magnet) return res.status(400).send('Forneça um magnet link na query: ?magnet=...');

    let torrent = client.get(magnet);
    if (!torrent) {
        client.add(magnet, { announce: TRACKERS_ARRAY, strategy: 'sequential' }, (newTorrent) => handleTorrent(newTorrent, req, res));
    } else {
        if (torrent.ready) handleTorrent(torrent, req, res);
        else torrent.on('ready', () => handleTorrent(torrent, req, res));
    }
});

function handleTorrent(torrent, req, res) {
    if (!torrent.files || torrent.files.length === 0) return res.status(404).send('Nenhum arquivo no torrent');
    const videoExts = ['mp4', 'mkv', 'webm', 'avi', 'mov', 'wmv', 'flv', 'ogg', 'm4v'];
    const videoFiles = torrent.files.filter(f => {
        const ext = f.name.split('.').pop().toLowerCase();
        return videoExts.includes(ext);
    });
    const file = videoFiles.length > 0
        ? videoFiles.reduce((a, b) => (a.length > b.length ? a : b))
        : torrent.files.reduce((a, b) => (a.length > b.length ? a : b));
    
    const ext = file.name.split('.').pop().toLowerCase();
    console.log(`[STREAM] Servindo: ${file.name} (${(file.length / 1024 / 1024).toFixed(1)} MB, ext: .${ext})`);

    const mimeMap = {
        'mp4': 'video/mp4',
        'm4v': 'video/mp4',
        'mkv': 'video/x-matroska',
        'webm': 'video/webm',
        'avi': 'video/x-msvideo',
        'ogg': 'video/ogg',
        'mov': 'video/quicktime',
    };
    const mimeType = mimeMap[ext] || 'video/mp4';

    const fileSize = file.length;
    const range = req.headers.range;

    if (range) {
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

        const chunksize = (end - start) + 1;
        const head = {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': mimeType,
        };

        res.writeHead(206, head);
        const stream = file.createReadStream({ start, end });
        stream.on('error', () => {});
        stream.pipe(res);
        
        let interval = setInterval(() => {
            console.log(`[P2P-${file.name.substring(0, 15)}] Buffer: ${(torrent.progress * 100).toFixed(2)}% | Vel: ${(torrent.downloadSpeed / 1024).toFixed(1)} KB/s | Peers: ${torrent.numPeers}`);
        }, 4000);

        res.on('close', () => { clearInterval(interval); try { stream.destroy(); } catch(e) {} });
    } else {
        const head = { 'Content-Length': fileSize, 'Content-Type': mimeType };
        res.writeHead(200, head);
        const stream = file.createReadStream();
        stream.on('error', () => {});
        stream.pipe(res);
        
        let interval = setInterval(() => {
            console.log(`[P2P-${file.name}] Progress: ${(torrent.progress * 100).toFixed(2)}% | Speed: ${(torrent.downloadSpeed / 1024).toFixed(1)} KB/s | Peers: ${torrent.numPeers}`);
        }, 3000);

        res.on('close', () => { clearInterval(interval); try { stream.destroy(); } catch(e) {} });
    }
}

// Downloads API
const downloadsCache = new Map();

app.post('/api/download/start', async (req, res) => {
    const { tmdbId, quality, type, season, episode } = req.body;
    try {
        let imdbId;
        if (type === 'tv') {
            const extIds = await fetch(`${TMDB_BASE}/tv/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r => r.json());
            imdbId = extIds.imdb_id;
        } else {
            let tmdbData = await fetch(`${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}&language=pt-BR`).then(r=>r.json());
            imdbId = tmdbData.imdb_id;
            if (!imdbId) {
                const extIds = await fetch(`${TMDB_BASE}/movie/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r=>r.json());
                imdbId = extIds.imdb_id;
            }
        }
        
        const best = await findBestTorrent(imdbId, type, season, episode, quality, 'any');
        if (!best) return res.status(404).json({ error: 'Nenhum torrent encontrado.' });

        const hash = best.infoHash;
        const filename = best.behaviorHints?.filename || (type === 'movie' ? "Filme.mkv" : "Episodio.mkv");
        let bestTrackers = TRACKERS;
        if (best.sources && best.sources.length > 0) {
            const extraTr = best.sources.filter(src => src.startsWith('tracker:')).map(src => `&tr=${encodeURIComponent(src.replace('tracker:', ''))}`).join('');
            bestTrackers += extraTr;
        }

        const magnetURI = `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(filename)}${bestTrackers}`;
        
        downloadsCache.set(hash, { hash, filename, tmdbId, type });
        
        client.add(magnetURI, { announce: TRACKERS_ARRAY, path: downloadsDir }, (torrent) => {
            downloadsCache.set(hash, { ...downloadsCache.get(hash), torrent });
        });

        res.json({ hash, filename });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/download/status/:hash', (req, res) => {
    const hash = req.params.hash;
    const download = downloadsCache.get(hash);
    
    if (!download) return res.status(404).json({ error: 'Download não encontrado' });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const interval = setInterval(() => {
        let torrent = client.get(hash);
        if (!torrent) {
            res.write(`data: ${JSON.stringify({ status: 'starting' })}\n\n`);
        } else {
            const info = {
                progress: torrent.progress,
                downloadSpeed: torrent.downloadSpeed,
                peers: torrent.numPeers,
                eta: torrent.timeRemaining,
                filename: download.filename,
                size: torrent.length,
                done: torrent.done
            };
            res.write(`data: ${JSON.stringify(info)}\n\n`);
            if (torrent.done) {
                clearInterval(interval);
                res.end();
            }
        }
    }, 2000);

    req.on('close', () => clearInterval(interval));
});

app.get('/api/download/file/:hash', (req, res) => {
    const hash = req.params.hash;
    const torrent = client.get(hash);
    if (!torrent || !torrent.done) return res.status(400).send('Download não concluído ou não encontrado');

    const file = torrent.files.reduce((a, b) => (a.length > b.length ? a : b));
    const filePath = path.join(downloadsDir, file.path);
    res.download(filePath, file.name);
});

app.delete('/api/download/:hash', (req, res) => {
    const hash = req.params.hash;
    const torrent = client.get(hash);
    if (torrent) {
        torrent.destroy(() => {
            downloadsCache.delete(hash);
            res.json({ success: true });
        });
    } else {
        downloadsCache.delete(hash);
        res.json({ success: true });
    }
});

app.get('/api/downloads', (req, res) => {
    const list = Array.from(downloadsCache.values()).map(d => {
        const torrent = client.get(d.hash);
        return {
            hash: d.hash,
            filename: d.filename,
            tmdbId: d.tmdbId,
            type: d.type,
            progress: torrent ? torrent.progress : 0,
            done: torrent ? torrent.done : false
        };
    });
    res.json(list);
});

process.on('uncaughtException', (err) => console.error('[ERRO NÃO TRATADO]', err.message));
process.on('unhandledRejection', (err) => console.error('[PROMISE REJEITADA]', err));

app.listen(PORT, () => console.log(`Cérebro de Streaming ativado em http://localhost:${PORT}`));
