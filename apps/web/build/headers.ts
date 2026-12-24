import type { SiteOptions } from './site';

const TURNSTILE = 'https://challenges.cloudflare.com';
/** Cloudflare's visitor statistics. It adds the script itself, and only on its own hosting. */
const STATS = { script: 'https://static.cloudflareinsights.com', send: 'https://cloudflareinsights.com' };

/**
 * Content-Security-Policy. Without ads: a tight allow-list, no inline scripts.
 * With ads: Google changes its ad domains without notice and only supports the
 * one-time-number ("nonce") form, so that is what a build with AdSense uses.
 */
export function cspFor(o: SiteOptions, nonce?: string): string {
  const api = o.apiUrl ? new URL(o.apiUrl).origin : '';
  const stats = o.host === 'cloudflare';
  const common = ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:"];
  // 'wasm-unsafe-eval': the 3D geometry decoder is WebAssembly. It does not allow eval().
  const rules = nonce
    ? [
        "default-src 'self'",
        `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval' 'wasm-unsafe-eval' 'unsafe-inline' https:`,
        'img-src * data: blob:',
        "font-src 'self' data: https:",
        `connect-src 'self' ${api} https:`,
        'frame-src https:',
      ]
    : [
        "default-src 'self'",
        `script-src 'self' 'wasm-unsafe-eval' ${TURNSTILE}${stats ? ` ${STATS.script}` : ''}`,
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        ['connect-src', "'self'", api, stats && STATS.send].filter(Boolean).join(' '),
        `frame-src ${TURNSTILE}`,
      ];
  // Only for a real deploy: on plain http://localhost it would send the browser to https.
  return [...rules, ...common, ...(o.siteUrl ? ['upgrade-insecure-requests'] : [])].join('; ');
}

const MONTHS = 'public, max-age=31536000, immutable';

/** Cloudflare Pages `_headers`. Art URLs carry a version (see lib/site.ts), so they can be cached for good. */
export function headersFile(o: SiteOptions): string {
  const art = ['/ship/*.glb', '/ship/*.json', '/ship/*.webp', '/img/*'];
  return `/*
  Content-Security-Policy: ${cspFor(o)}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin

# Cloudflare's own copies of the site must not compete with the real address in search results.
https://:project.pages.dev/*
  X-Robots-Tag: noindex

https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex

${['/assets/*', ...art].map((p) => `${p}\n  Cache-Control: ${MONTHS}`).join('\n\n')}
`;
}

/** Only used when ads are on: stamps a fresh one-time number on every page view. */
export function adsWorker(csp: string, below: string[]): string {
  return `// Written by the build because VITE_ADSENSE_CLIENT and an ad slot are set.
const CSP = ${JSON.stringify(csp)};
// One page answers for every address below it: /p/500 is /p.
const BELOW = ${JSON.stringify(below)};
class Stamp {
  constructor(nonce) { this.nonce = nonce; }
  element(el) { el.setAttribute('nonce', this.nonce); }
}
export default {
  async fetch(request, env) {
    // A 304 would pair a new number with an old page, so always ask for the whole page.
    const headers = new Headers(request.headers);
    headers.delete('if-none-match');
    headers.delete('if-modified-since');
    const url = new URL(request.url);
    const shared = BELOW.find((p) => url.pathname.startsWith(p + '/'));
    if (shared) url.pathname = shared;
    const page = await env.ASSETS.fetch(new Request(url, { method: request.method, headers }));
    if (!(page.headers.get('content-type') || '').includes('text/html')) return page;
    const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
    const out = new Headers(page.headers);
    out.set('content-security-policy', CSP.replace('NONCE', nonce));
    out.set('cache-control', 'no-store');
    out.delete('etag');
    return new HTMLRewriter()
      .on('script', new Stamp(nonce))
      .on('link[rel="modulepreload"]', new Stamp(nonce))
      .transform(new Response(page.body, { status: page.status, headers: out }));
  },
};
`;
}
