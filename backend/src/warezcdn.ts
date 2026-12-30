// @ts-nocheck
import express from 'express';

export const WAREZCDN_BASE_URL = (process.env.WAREZCDN_BASE_URL || 'https://warezcdn.click').replace(/\/$/, '');

export const WAREZCDN_IFRAME_ALLOW =
  'autoplay *; encrypted-media *; picture-in-picture *; fullscreen *; clipboard-write *; accelerometer *; gyroscope *; web-share *';

const ALLOWED_LISTA_PARAMS = [
  'category',
  'format',
  'type',
  'order',
  'q',
  'genre',
  'genero',
  'sport',
  'status',
  'limit',
] as const;

type CacheEntry = {
  body: string;
  contentType: string;
  expiresAt: number;
};

const responseCache = new Map<string, CacheEntry>();
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const GUIDE_CACHE_TTL_MS = 60 * 60 * 1000;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*["']([^"']*)["']/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    attrs[match[1]] = decodeXmlEntities(match[2]);
  }
  return attrs;
}

function extractTagText(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = regex.exec(block);
  return match ? decodeXmlEntities(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')) : '';
}

export interface XmltvChannel {
  id: string;
  displayName: string;
}

export interface XmltvProgramme {
  channel: string;
  start: string;
  stop: string;
  title: string;
  desc?: string;
  category?: string;
}

export function parseXmltvGuide(xml: string): { channels: XmltvChannel[]; programmes: XmltvProgramme[] } {
  const channels: XmltvChannel[] = [];
  const programmes: XmltvProgramme[] = [];

  const channelRegex = /<channel\b([^>]*)>([\s\S]*?)<\/channel>/gi;
  let chMatch: RegExpExecArray | null;
  while ((chMatch = channelRegex.exec(xml)) !== null) {
    const attrs = parseAttributes(chMatch[1]);
    const displayName = extractTagText(chMatch[2], 'display-name') || attrs.id || '';
    if (attrs.id) {
      channels.push({ id: attrs.id, displayName });
    }
  }

  const progRegex = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = progRegex.exec(xml)) !== null) {
    const attrs = parseAttributes(pMatch[1]);
    const title = extractTagText(pMatch[2], 'title');
    if (attrs.channel && title) {
      const desc = extractTagText(pMatch[2], 'desc');
      const category = extractTagText(pMatch[2], 'category');
      programmes.push({
        channel: attrs.channel,
        start: attrs.start || '',
        stop: attrs.stop || '',
        title,
        ...(desc ? { desc } : {}),
        ...(category ? { category } : {}),
      });
    }
  }

  return { channels, programmes };
}

async function fetchWarezCdn(url: string, ttlMs: number): Promise<{ body: string; contentType: string; ok: boolean; status: number }> {
  const cached = responseCache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return { body: cached.body, contentType: cached.contentType, ok: true, status: 200 };
  }

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'CNPJOTO-Streaming/2.0',
      Accept: 'application/json, application/xml, text/xml, text/html, */*',
    },
  });
  const body = await response.text();
  const contentType = response.headers.get('content-type') || 'application/json; charset=utf-8';

  if (response.ok) {
    responseCache.set(url, { body, contentType, expiresAt: Date.now() + ttlMs });
  }

  return { body, contentType, ok: response.ok, status: response.status };
}

function buildListaUrl(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const key of ALLOWED_LISTA_PARAMS) {
    const val = query[key];
    if (typeof val === 'string' && val.trim() !== '') {
      params.set(key, val.trim());
    }
  }
  return `${WAREZCDN_BASE_URL}/lista?${params.toString()}`;
}

async function handleListaProxy(
  req: express.Request,
  res: express.Response,
  overrides: Record<string, string> = {},
  ttlMs = DEFAULT_CACHE_TTL_MS,
) {
  try {
    const mergedQuery = { ...req.query, ...overrides };
    if (!mergedQuery.category) {
      return res.status(400).json({ error: 'O parâmetro category é obrigatório.' });
    }
    const targetUrl = buildListaUrl(mergedQuery);
    const result = await fetchWarezCdn(targetUrl, ttlMs);
    res.status(result.status).setHeader('Content-Type', result.contentType).send(result.body);
  } catch (error) {
    res.status(502).json({
      error: 'Não foi possível consultar a API do WarezCDN.',
      details: error instanceof Error ? error.message : String(error),
    });
  }
}

export function createWarezCdnRouter() {
  const router = express.Router();

  router.get('/config', (_req, res) => {
    res.json({
      baseUrl: WAREZCDN_BASE_URL,
      iframeAllow: WAREZCDN_IFRAME_ALLOW,
      embed: {
        movie: `${WAREZCDN_BASE_URL}/filme/{id}`,
        series: `${WAREZCDN_BASE_URL}/serie/{id}`,
        season: `${WAREZCDN_BASE_URL}/serie/{id}/{season}`,
        episode: `${WAREZCDN_BASE_URL}/serie/{id}/{season}/{episode}`,
        channel: `${WAREZCDN_BASE_URL}/canal/{id}`,
        event: `${WAREZCDN_BASE_URL}/eventos/{slug}`,
      },
      personalization: ['noEpList', 'color:hex', 'noLink', 'transparent'],
    });
  });

  router.get('/lista', (req, res) => {
    const isGuide = req.query.category === 'guia';
    return handleListaProxy(req, res, {}, isGuide ? GUIDE_CACHE_TTL_MS : DEFAULT_CACHE_TTL_MS);
  });

  router.get('/canais', (req, res) =>
    handleListaProxy(req, res, { category: 'canais', format: 'json' }),
  );

  router.get('/canais/categorias', (req, res) =>
    handleListaProxy(req, res, { category: 'channel_categories', format: 'json' }),
  );

  router.get('/eventos', (req, res) =>
    handleListaProxy(req, res, { category: 'eventos', format: 'json' }),
  );

  router.get('/eventos/categorias', (req, res) =>
    handleListaProxy(req, res, { category: 'event_categories', format: 'json' }),
  );

  router.get('/generos/:category', (req, res) =>
    handleListaProxy(req, res, { category: req.params.category, type: 'generos', format: 'json' }),
  );

  router.get('/pesquisa', (req, res) =>
    handleListaProxy(req, res, { category: 'pesquisa', format: 'json' }),
  );

  router.get('/guia', (req, res) =>
    handleListaProxy(req, res, { category: 'guia' }, GUIDE_CACHE_TTL_MS),
  );

  router.get('/guia.json', async (req, res) => {
    try {
      const targetUrl = `${WAREZCDN_BASE_URL}/lista?category=guia`;
      const result = await fetchWarezCdn(targetUrl, GUIDE_CACHE_TTL_MS);
      if (!result.ok) {
        return res.status(result.status).json({ error: 'Falha ao carregar o guia de programação.' });
      }
      const parsed = parseXmltvGuide(result.body);
      const channelFilter = typeof req.query.channel === 'string' ? req.query.channel.trim() : '';
      const programmes = channelFilter
        ? parsed.programmes.filter((item) => item.channel === channelFilter)
        : parsed.programmes;
      res.json({
        channels: parsed.channels,
        programmes,
        totalChannels: parsed.channels.length,
        totalProgrammes: programmes.length,
      });
    } catch (error) {
      res.status(502).json({
        error: 'Não foi possível processar o guia de programação XMLTV.',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  router.get('/calendario', async (_req, res) => {
    try {
      const result = await fetchWarezCdn(`${WAREZCDN_BASE_URL}/calendario.php`, DEFAULT_CACHE_TTL_MS);
      res.status(result.status).setHeader('Content-Type', result.contentType).send(result.body);
    } catch (error) {
      res.status(502).json({
        error: 'Não foi possível consultar o calendário do WarezCDN.',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  return router;
}
