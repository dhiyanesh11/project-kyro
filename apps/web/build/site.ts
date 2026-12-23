import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { NOT_FOUND, PAGES, type PageInfo } from '../src/lib/pages';
import { adsWorker, cspFor, headersFile } from './headers';

export interface SiteOptions {
  /** https://ark.yourdomain.in, or '' for a local build. */
  siteUrl: string;
  apiUrl: string;
  adsense: boolean;
  artVersion: string;
  /** Vercel reads its rules from vercel.json; Cloudflare Pages reads files in the build. */
  host: 'cloudflare' | 'vercel';
}

/** Same for every build until a picture, room or model changes. */
export function hashArt(...dirs: string[]): string {
  const h = createHash('sha256');
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const file = join(dir, name);
      if (statSync(file).isDirectory()) walk(file);
      else h.update(name).update(readFileSync(file));
    }
  };
  dirs.forEach(walk);
  return h.digest('hex').slice(0, 8);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function head(p: PageInfo, o: SiteOptions): string {
  const image = `${o.siteUrl}${p.image ?? '/img/og.jpg'}?v=${o.artVersion}`;
  const url = `${o.siteUrl}${p.path}`;
  const lines = [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    p.private ? '<meta name="robots" content="noindex" />' : o.siteUrl && `<link rel="canonical" href="${esc(url)}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="ARK-100K" />',
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    o.siteUrl && `<meta property="og:url" content="${esc(url)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ];
  if (p.path === '/') {
    // The first picture on the home page starts downloading before any script runs.
    lines.push(
      `<link rel="preload" as="image" href="/ship/hero.webp?v=${o.artVersion}" media="(min-width: 641px)" fetchpriority="high" />`,
      `<link rel="preload" as="image" href="/ship/hero_tall.webp?v=${o.artVersion}" media="(max-width: 640px)" fetchpriority="high" />`,
    );
  }
  return lines.filter(Boolean).join('\n    ');
}

const SLOT = /<!--page-->[\s\S]*?<!--\/page-->/;
const fill = (html: string, p: PageInfo, o: SiteOptions) => html.replace(SLOT, () => head(p, o));

/** Files that must never be published, even if an old copy is still in public/. */
const RETIRED = ['img/name_columns.webp', 'img/crew_18.webp', 'img/department_board.webp', 'img/picked_pods.webp', 'img/pod069_neighbours.webp', 'img/ark_hull.webp', 'img/ark_xray.webp', 'img/engines.webp', 'img/pod069.webp', ...['cockpit', 'medbay', 'garden', 'engineering', 'library', 'observation', 'kitchen', 'academy'].map((n) => `img/${n}.webp`)];

/** One HTML file per page, plus everything Cloudflare Pages and search engines read. */
export function site(options: SiteOptions): Plugin {
  let outDir = 'dist';
  return {
    name: 'ark-site',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    // Dev server: enough for the tab title. Builds keep the slot until every page is written below.
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (ctx.server ? fill(html, PAGES[0]!, options) : html) },
    closeBundle() {
      const write = (name: string, text: string) => {
        const file = join(outDir, name);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, text);
      };
      const shell = readFileSync(join(outDir, 'index.html'), 'utf8');
      if (!SLOT.test(shell)) throw new Error('index.html lost its <!--page--> slot');
      for (const p of PAGES) write(p.path === '/' ? 'index.html' : `${p.path.slice(1)}.html`, fill(shell, p, options));
      // Unknown addresses get this with a real 404 status, and the app shows its own message.
      write('404.html', fill(shell, NOT_FOUND, options));

      const open = PAGES.filter((p) => !p.private);
      if (options.siteUrl) {
        write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((p) => `  <url><loc>${options.siteUrl}${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
      }
      write('robots.txt', `User-agent: *\nAllow: /\n${options.siteUrl ? `\nSitemap: ${options.siteUrl}/sitemap.xml\n` : ''}`);

      const below = PAGES.filter((p) => p.below);
      if (options.host === 'cloudflare') {
        // Shared passes: every /p/500 is the same page, which then looks the pod up.
        write('_redirects', below.map((p) => `${p.path}/* ${p.path} 200`).join('\n') + '\n');

        write('_headers', headersFile(options));
        if (options.adsense) {
          write('_worker.js', adsWorker(cspFor(options, 'NONCE'), below.map((p) => p.path)));
          write('_routes.json', JSON.stringify({ version: 1, include: PAGES.flatMap((p) => (p.below ? [p.path, `${p.path}/*`] : [p.path])), exclude: [] }));
        }
      }
      for (const f of ['ads.txt.example', ...RETIRED]) rmSync(join(outDir, f), { force: true });
      console.info(`\nSite ready for ${options.siteUrl || 'local use'}: ${PAGES.length} pages, API at ${options.apiUrl || 'the same address'}, ads ${options.adsense ? 'on' : 'off'}.`);
    },
  };
}
