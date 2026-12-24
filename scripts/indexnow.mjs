// Tells Bing, Yandex and the others on indexnow.org which pages changed, so they don't have to find out by themselves.
// Google doesn't take part: it reads the sitemap.  SITE=https://… node scripts/indexnow.mjs
import { readdirSync } from 'node:fs';

const site = (process.env.SITE ?? '').replace(/\/$/, '');
if (!/^https:\/\/[^/]+$/.test(site)) throw new Error('SITE must be the live address, like https://ark.example.in');

// The key proves the site is ours. It is public: the search engines read it from the site.
const file = readdirSync(new URL('../apps/web/public/', import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!file) throw new Error('The key file is missing from apps/web/public');
const key = file.slice(0, 32);

const get = async (path) => {
  for (let i = 0; ; i++) {
    const res = await fetch(site + path, { cache: 'no-store' }).catch(() => null);
    const text = res?.ok ? await res.text() : '';
    // A release takes up to a minute to reach every Cloudflare server.
    if (path.endsWith('.txt') ? text.trim() === key : text.includes('<urlset')) return text;
    if (i === 11) throw new Error(`${site}${path} isn't ready`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
};
await get(`/${file}`);
const pages = [...(await get('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], day: m[2] }));

// Only pages with the newest date: repeating all of them on every release would count as spam.
const newest = pages.map((p) => p.day).sort().at(-1);
const urlList = pages.filter((p) => p.day === newest).map((p) => p.url);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${file}`, urlList }),
});
console.info(`IndexNow: ${urlList.length} of ${pages.length} pages sent (changed ${newest}), answer ${res.status} ${res.statusText} ${await res.text()}`);
if (!res.ok) process.exit(1);
