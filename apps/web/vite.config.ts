import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hashArt, site, type SiteOptions } from './build/site';
import { vercelProblems } from './build/vercel';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** A deploy with one of these missing would go live half broken, so it stops here instead. */
function checkDeploy(env: Record<string, string>): void {
  const problems: string[] = [];
  for (const [name, example] of [['VITE_SITE_URL', 'https://ark.yourdomain.in'], ['VITE_API_URL', 'https://api.yourdomain.in']] as const) {
    if (!/^https:\/\/[^/\s]+$/.test(env[name] ?? '') || /example|localhost/.test(env[name]!)) problems.push(`${name} should look like ${example} (no slash at the end)`);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(env.VITE_CONTACT_EMAIL ?? '')) problems.push('VITE_CONTACT_EMAIL is needed: the privacy page must say how to reach you');
  if (!env.VITE_TURNSTILE_SITE_KEY) problems.push('VITE_TURNSTILE_SITE_KEY is needed: without the human check, bots can use up your daily emails');
  if (env.VITE_ADSENSE_CLIENT && !/^ca-pub-\d{16}$/.test(env.VITE_ADSENSE_CLIENT)) problems.push('VITE_ADSENSE_CLIENT should look like ca-pub-1234567890123456');
  if (problems.length) throw new Error(`Not ready to deploy:\n- ${problems.join('\n- ')}`);
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, here('.'), 'VITE_');
  if (process.env.ARK_DEPLOY) checkDeploy(env);
  const onVercel = !!process.env.VERCEL && command === 'build';
  const artVersion = command === 'build' ? hashArt(here('public/ship'), here('public/img')) : 'dev';
  const options: SiteOptions = {
    siteUrl: (env.VITE_SITE_URL || (onVercel && process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/+$/, ''),
    apiUrl: env.VITE_API_URL ?? '',
    adClient: env.VITE_ADSENSE_CLIENT ?? '',
    ads: !!env.VITE_ADSENSE_CLIENT && !!(env.VITE_ADSENSE_SLOT_HOME_TOP || env.VITE_ADSENSE_SLOT_HOME_BOTTOM || env.VITE_ADSENSE_SLOT_READ),
    searchCode: env.VITE_GOOGLE_SEARCH_CODE ?? '',
    artVersion,
    host: onVercel ? 'vercel' : 'cloudflare',
  };
  if (onVercel) {
    const problems = vercelProblems(env, process.env, options, readFileSync(here('../../vercel.json'), 'utf8'));
    if (problems.length) throw new Error(`Not ready for Vercel:\n- ${problems.join('\n- ')}`);
  }
  return {
    plugins: [react(), site(options)],
    define: { __ART_VERSION__: JSON.stringify(artVersion) },
    server: {
      port: 5173,
      strictPort: true,
      // Same-origin in development: cookies and CSRF behave exactly like production.
      proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } },
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      // One stylesheet: pages arrive as finished HTML and must not wait for a script to get their looks.
      cssCodeSplit: false,
      chunkSizeWarningLimit: 1400,
      rollupOptions: {
        output: {
          // Each library gets its own file, and React must not end up inside the 3D one:
          // otherwise every page downloads the 3D engine.
          manualChunks(id) {
            if (/vite\/preload-helper|commonjsHelpers/.test(id)) return 'react'; // tiny helpers every page needs
            if (!id.includes('node_modules/')) return undefined;
            const pkg = id.split('node_modules/').pop()!;
            if (/^(react|react-dom|react-router|react-router-dom|scheduler|cookie|set-cookie-parser)\//.test(pkg)) return 'react';
            if (pkg.startsWith('three/')) return 'three';
            if (/^(@react-three|three-|troika|maath|camera-controls|meshline|zustand|its-fine|suspend-react|react-use-measure|use-sync-external-store|@use-gesture|detect-gpu|stats|tunnel-rat|hls|@mediapipe|glsl-noise|bidi-js|webgl-sdf|utility-types|@monogrid)/.test(pkg)) return 'r3f';
            return undefined;
          },
        },
      },
    },
  };
});
