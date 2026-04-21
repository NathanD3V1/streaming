import express from 'express';
import cors from 'cors';
import WebTorrent from 'webtorrent';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const client = new WebTorrent();
const PORT = 3000;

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
    'wss://tracker.fastcast.nz'
];
const TRACKERS = TRACKERS_ARRAY.map(tr => `&tr=${encodeURIComponent(tr)}`).join('');

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Função auxiliar para injetar o Torrent rapidamente (Bypassar DHT)
async function injectTorrent(client, hash, magnetURI, req, res) {
    // 1. Gerenciar múltiplos torrents: LIMITAR APENAS para evitar crash
    // Permite que múltiplos usuários assistam torrents diferentes ao mesmo tempo
    if (client.torrents.length > 10) {
        for (let t of client.torrents) {
            if (t.infoHash && t.infoHash.toLowerCase() !== hash.toLowerCase()) {
                console.log(`[CLEANUP] Limite atingido. Destruindo torrent inativo: ${t.name}`);
                t.destroy();
                break; // Libera espaço para 1 novo
            }
        }
    }

    // 2. Se O MESMO torrent já está no engine, aproveita ele! (Evita Timeout de 45s no reload)
    const existing = client.torrents.find(t => t.infoHash && t.infoHash.toLowerCase() === hash.toLowerCase());
    if (existing) {
        console.log(`[PLAY] Torrent já está rodando. Reutilizando metadados/DHT!`);
        if (existing.ready) {
            handleTorrent(existing, req, res);
        } else {
            // Se ainda está baixando metadados, pendura o evento
            existing.on('ready', () => handleTorrent(existing, req, res));
        }
        return;
    }

    const startStreaming = (torrent) => {
        console.log(`[PLAY] Torrent pronto! ${torrent.files.length} arquivos`);
        handleTorrent(torrent, req, res);
    };

    try {
        console.log(`[FAST-TRACK] Tentando baixar metadados rapidamente...`);
        let buffer = null;
        const cacheUrls = [
            `https://torrents.csv.zone/torrent/${hash}`,
            `https://btcache.me/torrent/${hash}`,
            `https://itorrents.org/torrent/${hash}.torrent`
        ];

        for (let url of cacheUrls) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 seg limite
                const reqFast = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: controller.signal });
                clearTimeout(timeoutId);
                
                if (reqFast.ok) {
                    const arrBuf = await reqFast.arrayBuffer();
                    buffer = Buffer.from(arrBuf);
                    console.log(`[FAST-TRACK] Sucesso em baixar .torrent via ${url}`);
                    break;
                }
            } catch(e) {}
        }

        if (buffer) {
            client.add(buffer, { announce: TRACKERS_ARRAY }, startStreaming);
        } else {
            throw new Error(`Todos os caches falharam.`);
        }
    } catch (e) {
        console.log(`[FAST-TRACK] Falhou (${e.message}). Conectando aos ${TRACKERS_ARRAY.length} Trackers DHT (Magnet) ...`);
        client.add(magnetURI, { announce: TRACKERS_ARRAY }, startStreaming);
    }
}

// Cache em memória para evitar Rate Limit das consultas de Lazy Load
const availabilityCache = new Map();

// ==========================================
// API: Checar Disponibilidade e Dublagem (Lazy Load)
// ==========================================
app.get('/api/check-availability/:type/:tmdbId', async (req, res) => {
    const { type, tmdbId } = req.params;
    const cacheKey = `${type}-${tmdbId}`;

    if (availabilityCache.has(cacheKey)) {
        return res.json(availabilityCache.get(cacheKey));
    }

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

        if (!imdbId) {
            const result = { dubbed: false, error: true };
            availabilityCache.set(cacheKey, result);
            return res.json(result);
        }

        let torrentioUrl, brazucaUrl;
        if (type === 'tv') {
            // Assume proxy S01E01 para testar se a série tem sementes dubladas no geral
            torrentioUrl = `https://torrentio.strem.fun/language=portuguese/stream/series/${imdbId}:1:1.json`;
            brazucaUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/series/${imdbId}:1:1.json`;
        } else {
            torrentioUrl = `https://torrentio.strem.fun/language=portuguese/stream/movie/${imdbId}.json`;
            brazucaUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/movie/${imdbId}.json`;
        }

        const [resT, resB] = await Promise.allSettled([
            fetch(torrentioUrl).then(r => r.json()),
            fetch(brazucaUrl).then(r => r.json())
        ]);
        
        let allStreams = [];
        if (resT.status === 'fulfilled' && resT.value?.streams) allStreams.push(...resT.value.streams);
        if (resB.status === 'fulfilled' && resB.value?.streams) allStreams.push(...resB.value.streams);

        if (allStreams.length === 0) {
            const result = { available: false, dubbed: false };
            availabilityCache.set(cacheKey, result); // Guarda no cache por segurança
            return res.json(result);
        }

        // Checar se algum dos streams contém dublado
        const isDubbed = allStreams.some(s => (s.title||'').toLowerCase().includes('dublado') || (s.title||'').toLowerCase().includes('dual'));
        
        const result = { available: true, dubbed: isDubbed };
        availabilityCache.set(cacheKey, result);
        setTimeout(() => availabilityCache.delete(cacheKey), 1000 * 60 * 30); // Limpa cache após 30 min pra prevenir memory leak

        res.json(result);
    } catch (error) {
        console.error('[LAZY-LOAD] Erro', error.message);
        res.json({ available: false, dubbed: false });
    }
});

// ==========================================
// API: Buscar + Resolver + Streamar FILMES (Stremio Addon Engine)
// ==========================================
app.get('/play/:tmdbId', async (req, res) => {
    const tmdbId = req.params.tmdbId;
    console.log(`\n[PLAY] Iniciando reprodução Mestre para TMDB ID: ${tmdbId}`);

    try {
        let tmdbRes = await fetch(`${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}&language=pt-BR`);
        
        if (!tmdbRes.ok) {
            return res.status(502).send('Falha ao obter metadados do filme.');
        }
        
        let tmdbData = await tmdbRes.json();
        let imdbId = tmdbData.imdb_id;
        if (!imdbId) {
            const extIds = await fetch(`${TMDB_BASE}/movie/${tmdbId}/external_ids?api_key=${TMDB_API_KEY}`).then(r=>r.json());
            imdbId = extIds.imdb_id;
        }

        if (!imdbId) return res.status(404).send('Filme não possui IMDB ID.');
        console.log(`[PLAY] IMDB ID resolvido: ${imdbId}`);

        // --- STREMIO ADDON ENGINE (Torrentio + Brazuca) ---
        const torrentioUrl = `https://torrentio.strem.fun/language=portuguese/stream/movie/${imdbId}.json`;
        const brazucaUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/movie/${imdbId}.json`;
        
        let allStreams = [];

        const [resT, resB] = await Promise.allSettled([
            fetch(torrentioUrl).then(r => r.json()),
            fetch(brazucaUrl).then(r => r.json())
        ]);
        
        if (resT.status === 'fulfilled' && resT.value?.streams) {
            const dubT = resT.value.streams.filter(s => s.title?.toLowerCase().includes('dublado') || s.title?.toLowerCase().includes('dual'));
            allStreams.push(...dubT);
        }
        
        if (resB.status === 'fulfilled' && resB.value?.streams) {
            allStreams.push(...resB.value.streams);
        }

        if (allStreams.length === 0) {
            return res.status(404).send('Nenhum torrent dublado encontrado nos provedores reais.');
        }

        // Extrai as Sementes do título Stremio (ex: "👤 24")
        const getSeeders = (s) => {
            const match = (s.title || '').match(/👤\s*(\d+)/);
            return match ? parseInt(match[1]) : 0;
        };

        allStreams.sort((a, b) => getSeeders(b) - getSeeders(a));

        const quality = req.query.quality || 'any';
        const isCompatible = (t) => {
            const n = (t.behaviorHints?.filename || t.title || '').toLowerCase();
            return !n.includes('x265') && !n.includes('hevc') && !n.includes('h265') && !n.includes('.avi') && !n.includes('dvdrip');
        };

        // Escolhe o Melhor
        let best;
        if (quality !== 'any') {
            best = allStreams.find(s => (s.name||'').includes(quality) && isCompatible(s) && getSeeders(s) > 0);
        }
        
        if (!best) best = allStreams.find(s => (s.name||'').includes('1080p') && isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => (s.name||'').includes('720p') && isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => getSeeders(s) > 0); // Desespero puro (pode ser hevc)
        if (!best) best = allStreams[0]; // Sem semente, arrisca

        const hash = best.infoHash;
        const filename = best.behaviorHints?.filename || "Filme.mkv";
        
        // Adiciona Trackers extras providos pelo Brazuca, senão usa os globais
        let bestTrackers = TRACKERS;
        if (best.sources && best.sources.length > 0) {
            const extraTr = best.sources.filter(src => src.startsWith('tracker:')).map(src => `&tr=${encodeURIComponent(src.replace('tracker:', ''))}`).join('');
            bestTrackers += extraTr;
        }

        const magnetURI = `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(filename)}${bestTrackers}`;
        console.log(`[PLAY] Selecionado: ${filename} (Seeders do Motor: ${getSeeders(best)})`);

        await injectTorrent(client, hash, magnetURI, req, res);

    } catch (err) {
        console.error("[PLAY] Erro Stremio Engine:", err.message);
        res.status(500).send('Erro interno ao invocar addons.');
    }
});

// ==========================================
// API: Buscar + Resolver + Streamar SÉRIES (Stremio Addon Engine)
// ==========================================
app.get('/play-series', async (req, res) => {
    const { seriesName, season, episode, quality } = req.query;
    
    if (!seriesName || !season || !episode) return res.status(400).send('Faltam parâmetros da série.');

    try {
        const cleanSeriesName = seriesName.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        console.log(`\n[PLAY-SERIES] Buscando IMDB para: ${cleanSeriesName}`);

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
        console.log(`[PLAY-SERIES] Stremio IMDB: ${imdbId} S${sStr}E${eStr}`);

        // --- STREMIO ADDON ENGINE ---
        const torrentioUrl = `https://torrentio.strem.fun/language=portuguese/stream/series/${imdbId}:${sStr}:${eStr}.json`;
        const brazucaUrl = `https://94c8cb9f702d-brazuca-torrents.baby-beamup.club/stream/series/${imdbId}:${sStr}:${eStr}.json`;
        
        let allStreams = [];

        const [resT, resB] = await Promise.allSettled([
            fetch(torrentioUrl).then(r => r.json()),
            fetch(brazucaUrl).then(r => r.json())
        ]);
        
        if (resT.status === 'fulfilled' && resT.value?.streams) {
            const dubT = resT.value.streams.filter(s => s.title?.toLowerCase().includes('dublado') || s.title?.toLowerCase().includes('dual'));
            allStreams.push(...dubT);
        }
        
        if (resB.status === 'fulfilled' && resB.value?.streams) {
            allStreams.push(...resB.value.streams);
        }

        if (allStreams.length === 0) {
            return res.status(404).send('Nenhum torrent dublado encontrado nos provedores.');
        }

        const getSeeders = (s) => {
            const match = (s.title || '').match(/👤\s*(\d+)/);
            return match ? parseInt(match[1]) : 0;
        };

        allStreams.sort((a, b) => getSeeders(b) - getSeeders(a));

        const prefQuality = quality || 'any';
        const isCompatible = (t) => {
            const n = (t.behaviorHints?.filename || t.title || '').toLowerCase();
            return !n.includes('x265') && !n.includes('hevc') && !n.includes('h265') && !n.includes('.avi') && !n.includes('dvdrip');
        };

        let best;
        if (prefQuality !== 'any') {
            best = allStreams.find(s => (s.name||'').includes(prefQuality) && isCompatible(s) && getSeeders(s) > 0);
        }
        
        if (!best) best = allStreams.find(s => (s.name||'').includes('1080p') && isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => (s.name||'').includes('720p') && isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => isCompatible(s) && getSeeders(s) > 0);
        if (!best) best = allStreams.find(s => getSeeders(s) > 0);
        if (!best) best = allStreams[0];

        const hash = best.infoHash;
        const filename = best.behaviorHints?.filename || "Episodio.mkv";
        
        let bestTrackers = TRACKERS;
        if (best.sources && best.sources.length > 0) {
            const extraTr = best.sources.filter(src => src.startsWith('tracker:')).map(src => `&tr=${encodeURIComponent(src.replace('tracker:', ''))}`).join('');
            bestTrackers += extraTr;
        }

        const magnetURI = `magnet:?xt=urn:btih:${hash}&dn=${encodeURIComponent(filename)}${bestTrackers}`;
        console.log(`[PLAY-SERIES] Selecionado: ${filename} (Seeders: ${getSeeders(best)})`);

        await injectTorrent(client, hash, magnetURI, req, res);

    } catch (err) {
        console.error("[PLAY-SERIES] Erro Stremio Engine:", err.message);
        res.status(500).send('Erro interno ao invocar addons de séries.');
    }
});

// ==========================================
// API: Stream direto por magnet (fallback)
// ==========================================
app.get('/stream', (req, res) => {
    const magnet = req.query.magnet;
    
    if (!magnet) {
        return res.status(400).send('Forneça um magnet link na query: ?magnet=...');
    }

    let torrent = client.get(magnet);

    if (!torrent) {
        client.add(magnet, (newTorrent) => {
            handleTorrent(newTorrent, req, res);
        });
    } else {
        if (torrent.ready) {
            handleTorrent(torrent, req, res);
        } else {
            torrent.on('ready', () => handleTorrent(torrent, req, res));
        }
    }
});

// ==========================================
// Handler de Torrent → Stream HTTP
// ==========================================
function handleTorrent(torrent, req, res) {
    const file = torrent.files.reduce((a, b) => (a.length > b.length ? a : b));
    const ext = file.name.split('.').pop().toLowerCase();

    let mimeType = 'video/mp4';
    if (ext === 'mkv') mimeType = 'video/webm'; // Chromium decodea mkv interno se mimetype for webm
    if (ext === 'webm') mimeType = 'video/webm';
    if (ext === 'avi') mimeType = 'video/x-msvideo';
    if (ext === 'ogg') mimeType = 'video/ogg';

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
        stream.on('error', () => { /* ignorar erros de stream */ });
        stream.pipe(res);
        
        // --- TELEMETRIA P2P ---
        let interval = setInterval(() => {
            console.log(`[P2P-${file.name.substring(0, 15)}] Buffer: ${(torrent.progress * 100).toFixed(2)}% | Vel: ${(torrent.downloadSpeed / 1024).toFixed(1)} KB/s | Peers (Sementes online): ${torrent.numPeers}`);
        }, 4000);

        res.on('close', () => {
            clearInterval(interval);
            try { stream.destroy(); } catch(e) {}
        });

    } else {
        const head = {
            'Content-Length': fileSize,
            'Content-Type': mimeType,
        };
        res.writeHead(200, head);
        const stream = file.createReadStream();
        stream.on('error', () => { /* ignorar erros de stream */ });
        stream.pipe(res);
        
        let interval = setInterval(() => {
            console.log(`[P2P-${file.name}] Progress: ${(torrent.progress * 100).toFixed(2)}% | Speed: ${(torrent.downloadSpeed / 1024).toFixed(1)} KB/s | Peers: ${torrent.numPeers}`);
        }, 3000);

        res.on('close', () => {
            clearInterval(interval);
            try { stream.destroy(); } catch(e) {}
        });
    }
}

// Evitar crash global por erros não tratados (ex: desconexão prematura)
process.on('uncaughtException', (err) => {
    console.error('[ERRO NÃO TRATADO]', err.message);
});
process.on('unhandledRejection', (err) => {
    console.error('[PROMISE REJEITADA]', err);
});

app.listen(PORT, () => {
    console.log(`Cérebro de Streaming ativado em http://localhost:${PORT}`);
});
