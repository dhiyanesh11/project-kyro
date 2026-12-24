import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import { EPISODES } from '../src/content/episodes';
import { NOT_FOUND, OPENED, PAGES, type PageInfo, parentOf } from '../src/lib/pages';
import { adsWorker, cspFor, headersFile } from './headers';

export interface SiteOptions {
  /** https://ark.yourdomain.in, or '' for a local build. */
  siteUrl: string;
  apiUrl: string;
  /** ca-pub-…, or ''. Puts Google's ownership tag on every page and writes ads.txt. */
  adClient: string;
  /** Ad boxes are in use: needs the publisher id and at least one slot. */
  ads: boolean;
  artVersion: string;
  /** Google Search Console's code for "this site is mine", or ''. */
  searchCode: string;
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

/** How people type the name. The first one is what search engines should show. */
const SPELLINGS = ['Ark100K', 'ark100k', 'ARK 100K', 'ark100k.space'];

const MAKER = { '@type': 'Organization', name: 'storiesbykyro', sameAs: ['https://www.youtube.com/@storiesbykyro', 'https://www.instagram.com/storiesbykyro/'] };

/** The page once more, for search engines: what it is, who made it, when it changed and where it sits on the site. */
function describe(p: PageInfo, o: SiteOptions, url: string, image: string): object[] {
  const org = { ...MAKER, '@id': `${o.siteUrl}/#maker`, url: `${o.siteUrl}/about`, logo: `${o.siteUrl}/icon-512.png` };
  if (p.path === '/') {
    const story = {
      '@type': 'CreativeWorkSeries', '@id': `${o.siteUrl}/#story`, name: 'ARK-100K', alternateName: SPELLINGS, url: `${o.siteUrl}/story`, genre: 'Science fiction', inLanguage: 'en', image, author: { '@id': org['@id'] },
      description: 'An animated story about a colony ship that can’t leave until 100,000 people are on board.',
      hasPart: EPISODES.map((e) => ({ '@type': 'CreativeWork', name: e.title, position: e.day, description: e.summary, url: `${o.siteUrl}/story/${e.slug}`, ...(e.youtube && { sameAs: `https://www.youtube.com/shorts/${e.youtube}` }) })),
    };
    return [org, { '@type': 'WebSite', '@id': `${o.siteUrl}/#site`, url: `${o.siteUrl}/`, name: 'ARK-100K', alternateName: SPELLINGS, description: p.description, inLanguage: 'en', publisher: { '@id': org['@id'] }, about: { '@id': story['@id'] } }, story];
  }
  const short = (title: string) => title.replace(/ \| ARK-100K$/, '');
  const up = parentOf(p.path);
  const trail = [{ name: 'ARK-100K', url: `${o.siteUrl}/` }, ...(up ? [{ name: up.name, url: `${o.siteUrl}${up.to}` }] : []), { name: short(p.title), url }];
  const out: object[] = [{ '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: t.url })) }];
  if (p.article) {
    out.push({ '@type': 'Article', headline: short(p.title), description: p.description, image: [image], datePublished: OPENED, dateModified: p.updated ?? OPENED, inLanguage: 'en', mainEntityOfPage: url, author: org, publisher: org, isPartOf: { '@id': `${o.siteUrl}/#site` } });
  }
  return out;
}

function head(p: PageInfo, o: SiteOptions): string {
  const image = `${o.siteUrl}${p.image ?? '/img/og.jpg'}?v=${o.artVersion}`;
  const url = `${o.siteUrl}${p.path}`;
  const lines = [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    o.adClient && `<meta name="google-adsense-account" content="${esc(o.adClient)}" />`,
    p.private || p.tool ? '<meta name="robots" content="noindex" />' : o.siteUrl && `<link rel="canonical" href="${esc(url)}" />`,
    p.path === '/' && o.searchCode && `<meta name="google-site-verification" content="${esc(o.searchCode)}" />`,
    `<meta property="og:type" content="${p.article ? 'article' : 'website'}" />`,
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
  // "<" is written as a code, so that no text can ever close the script tag.
  if (o.siteUrl && !p.private && !p.tool) lines.push(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': describe(p, o, url, image) }).replace(/</g, '\\u003c')}</script>`);
  return lines.filter(Boolean).join('\n    ');
}

const ROOT = '<div id="root"></div>';

/**
 * Builds the site a second time for Node and asks it for every public page as HTML. Search engines, link
 * previews and slow phones then get the words at once, not an empty page that fills in later.
 */
async function renderer(c: ResolvedConfig, artVersion: string): Promise<(path: string) => Promise<string>> {
  const outDir = join(c.root, 'node_modules/.prerender');
  await build({
    root: c.root,
    mode: c.mode,
    configFile: false,
    logLevel: 'warn',
    plugins: [react()],
    define: { __ART_VERSION__: JSON.stringify(artVersion) },
    build: { ssr: 'src/prerender.tsx', outDir, emptyOutDir: true, copyPublicDir: false, target: 'node20', rollupOptions: { output: { entryFileNames: 'prerender.mjs' } } },
  });
  const { render } = (await import(pathToFileURL(join(outDir, 'prerender.mjs')).href)) as { render: (path: string) => Promise<string> };
  return render;
}

const SLOT = /<!--page-->[\s\S]*?<!--\/page-->/;
const fill = (html: string, p: PageInfo, o: SiteOptions) => html.replace(SLOT, () => head(p, o));

/** Files that must never be published, even if an old copy is still in public/. */
const RETIRED = ['img/name_columns.webp', 'img/crew_18.webp', 'img/department_board.webp', 'img/picked_pods.webp', 'img/pod069_neighbours.webp', 'img/ark_hull.webp', 'img/ark_xray.webp', 'img/engines.webp', 'img/pod069.webp', ...['cockpit', 'medbay', 'garden', 'engineering', 'library', 'observation', 'kitchen', 'academy'].map((n) => `img/${n}.webp`)];

/** One HTML file per page, plus everything Cloudflare Pages and search engines read. */
export function site(options: SiteOptions): Plugin {
  let outDir = 'dist';
  let config: ResolvedConfig;
  return {
    name: 'ark-site',
    configResolved(c) {
      config = c;
      outDir = resolve(c.root, c.build.outDir);
    },
    // Dev server: enough for the tab title. Builds keep the slot until every page is written below.
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (ctx.server ? fill(html, PAGES[0]!, options) : html) },
    async closeBundle() {
      const write = (name: string, text: string) => {
        const file = join(outDir, name);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, text);
      };
      const shell = readFileSync(join(outDir, 'index.html'), 'utf8');
      if (!SLOT.test(shell)) throw new Error('index.html lost its <!--page--> slot');
      if (!shell.includes(ROOT)) throw new Error('index.html lost its empty root');
      const render = await renderer(config, options.artVersion);
      for (const p of PAGES) {
        // Personal pages stay empty: what they show depends on who is looking.
        const body = p.private ? '' : await render(p.path);
        write(p.path === '/' ? 'index.html' : `${p.path.slice(1)}.html`, fill(shell, p, options).replace(ROOT, () => `<div id="root">${body}</div>`));
      }
      // Unknown addresses get this with a real 404 status, and the app shows its own message.
      write('404.html', fill(shell, NOT_FOUND, options));

      const open = PAGES.filter((p) => !p.private && !p.tool);
      if (options.siteUrl) {
        write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((p) => `  <url><loc>${options.siteUrl}${p.path}</loc><lastmod>${p.updated ?? OPENED}</lastmod></url>`).join('\n')}\n</urlset>\n`);
      }
      write('robots.txt', `User-agent: *\nAllow: /\n${options.siteUrl ? `\nSitemap: ${options.siteUrl}/sitemap.xml\n` : ''}`);

      // Google's line for "this site is mine". The last part is Google's own id, the same for everyone.
      if (options.adClient) write('ads.txt', `google.com, ${options.adClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);

      const below = PAGES.filter((p) => p.below);
      if (options.host === 'cloudflare') {
        // Shared passes: every /p/500 is the same page, which then looks the pod up.
        write('_redirects', below.map((p) => `${p.path}/* ${p.path} 200`).join('\n') + '\n');

        write('_headers', headersFile(options));
        if (options.ads) {
          write('_worker.js', adsWorker(cspFor(options, 'NONCE'), below.map((p) => p.path)));
          write('_routes.json', JSON.stringify({ version: 1, include: PAGES.flatMap((p) => (p.below ? [p.path, `${p.path}/*`] : [p.path])), exclude: [] }));
        }
      }
      for (const f of RETIRED) rmSync(join(outDir, f), { force: true });
      console.info(`\nSite ready for ${options.siteUrl || 'local use'}: ${PAGES.length} pages, API at ${options.apiUrl || 'the same address'}, publisher id ${options.adClient ? 'set' : 'not set'}, ads ${options.ads ? 'on' : 'off'}.`);
    },
  };
}
