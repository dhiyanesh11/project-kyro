import { cspFor } from './headers';
import type { SiteOptions } from './site';

/** What would leave the live site broken. Stopping the build keeps the last good version online. */
export function vercelProblems(env: Record<string, string>, host: NodeJS.ProcessEnv, o: SiteOptions, vercelJson: string): string[] {
  const out: string[] = [];
  if (!/^https:\/\/[^/\s]+$/.test(host.API_ORIGIN ?? '')) out.push('API_ORIGIN should be the Render address, like https://ark100k-api.onrender.com (no slash at the end)');
  if ((host.PROXY_SECRET ?? '').length < 32) out.push('PROXY_SECRET is needed: the same value as on Render');
  if (o.apiUrl) out.push('VITE_API_URL must be empty here: the website forwards /api to Render itself, which keeps log-ins working');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(env.VITE_CONTACT_EMAIL ?? '')) out.push('VITE_CONTACT_EMAIL is needed: the privacy page must say how to reach you');
  if (!env.VITE_TURNSTILE_SITE_KEY) out.push('VITE_TURNSTILE_SITE_KEY is needed (write off to run without the human check, on Render too)');
  if (o.adsense) out.push('VITE_ADSENSE_CLIENT is not supported on Vercel. Ads need the Cloudflare setup in docs/DEPLOY.md');
  const csp = cspFor({ ...o, siteUrl: 'https://live' });
  if (!vercelJson.includes(JSON.stringify(csp).slice(1, -1))) out.push(`vercel.json has an old Content-Security-Policy. It should be:\n  ${csp}`);
  return out;
}
