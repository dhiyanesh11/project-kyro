import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyError, FastifyInstance, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import type { AppConfig } from '../config/index.js';
import { AppError } from '../lib/errors.js';
import { safeEqual } from '../lib/crypto.js';
import type { Cookies } from './cookies.js';

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * One IPv6 customer owns a whole /64 and can use any address in it, so limits
 * and hashes treat the /64 as one. IPv4 addresses pass through unchanged.
 */
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip;
  const mapped = ip.match(/(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (mapped) return mapped;
  const [head = '', tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const full = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

export const PROXY_HEADER = 'x-ark-proxy';

/**
 * Real client IP. Headers can be faked, so they only count when nobody can reach this server directly:
 *  - TRUST_CF: a Cloudflare tunnel is the only way in
 *  - PROXY_SECRET: every request has shown the secret by now; Vercel puts the visitor first in the list
 */
export function clientIp(req: FastifyRequest, config: Pick<AppConfig, 'trustCloudflare' | 'proxySecret'>): string {
  const from = config.trustCloudflare ? req.headers['cf-connecting-ip'] : config.proxySecret ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0]!.trim() : undefined;
  return typeof from === 'string' && from && from.length <= 45 ? from : req.ip;
}

/** Two letters, like IN. Cloudflare works it out from the connection (its "IP Geolocation" setting). XX and T1 mean it can't tell. */
export function countryOf(req: FastifyRequest, config: Pick<AppConfig, 'trustCloudflare'>): string | null {
  const code = config.trustCloudflare ? req.headers['cf-ipcountry'] : undefined;
  return typeof code === 'string' && /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : null;
}

function requestOrigin(req: FastifyRequest): string | undefined {
  const origin = req.headers.origin;
  if (origin) return origin;
  const referer = req.headers.referer;
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

/** A page this server handed out itself (modules/dashboard). Browsers set both headers, so another site can't fake it. */
function isOwnPage(req: FastifyRequest, origin: string): boolean {
  return URL.canParse(origin) && new URL(origin).host === req.headers.host;
}

export default fp<{ config: AppConfig; cookies: Cookies }>(async (app: FastifyInstance, { config, cookies }) => {
  // Behind Vercel: only requests the website forwarded. The host's own health check stays open.
  const secret = config.proxySecret;
  if (secret) {
    app.addHook('onRequest', async (req) => {
      if (req.url === '/healthz') return;
      const shown = req.headers[PROXY_HEADER];
      if (typeof shown !== 'string' || !safeEqual(shown, secret)) throw new AppError(403, 'not_here', 'Open the website instead.');
    });
  }

  await app.register(helmet, {
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'same-site' },
    hsts: config.cookie.secure ? { maxAge: 31_536_000, includeSubDomains: false } : false,
  });

  await app.register(cors, {
    origin: (origin, cb) => cb(null, !origin || config.webOrigins.includes(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['content-type', 'x-csrf-token'],
    maxAge: 600,
  });

  await app.register(cookie);

  await app.register(rateLimit, {
    global: true,
    // Indian mobile carriers put hundreds of phones behind one IPv4 address, so the
    // general limit only stops floods. Sensitive routes have their own limits.
    max: 1500,
    timeWindow: '1 minute',
    keyGenerator: (req) => networkOf(clientIp(req, config)),
    errorResponseBuilder: (_req, ctx) =>
      new AppError(429, 'rate_limited', 'Slow down a little and try again.', undefined, Math.ceil(ctx.ttl / 1000)),
  });

  // CSRF defence in depth: SameSite=Lax cookies + exact Origin allow-list + double-submit token.
  app.addHook('onRequest', async (req) => {
    if (!UNSAFE.has(req.method)) return;
    const origin = requestOrigin(req);
    if (!origin || !(config.webOrigins.includes(origin) || isOwnPage(req, origin))) {
      throw new AppError(403, 'bad_origin', 'Request blocked.');
    }
    const header = req.headers['x-csrf-token'];
    const cookieValue = cookies.read(req, cookies.csrf);
    if (typeof header !== 'string' || !cookieValue || !safeEqual(header, cookieValue)) {
      throw new AppError(403, 'csrf', 'Your session expired. Refresh the page and try again.');
    }
  });

  app.setErrorHandler((err: FastifyError | AppError, req, reply) => {
    if (err instanceof AppError) {
      if (err.retryAfterSec) reply.header('retry-after', String(err.retryAfterSec));
      return reply.status(err.status).send({ error: err.code, message: err.message, fields: err.fields });
    }
    const status = err.statusCode ?? 500;
    if (status === 413) return reply.status(413).send({ error: 'too_large', message: 'Request too large.' });
    if (status === 415 || err.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') {
      return reply.status(415).send({ error: 'bad_content_type', message: 'Send JSON.' });
    }
    if (status >= 400 && status < 500) {
      return reply.status(status).send({ error: 'bad_request', message: 'Bad request.' });
    }
    req.log.error({ err }, 'unhandled error');
    return reply.status(500).send({ error: 'server_error', message: 'Something went wrong on our side.' });
  });

  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'not_found', message: 'Not found.' }));
});
