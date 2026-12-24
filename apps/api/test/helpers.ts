import type { FastifyInstance, LightMyRequestResponse } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config/index.js';
import { MemoryMailer } from '../src/lib/mailer.js';

export const ORIGIN = 'http://localhost:5173';

/** Holds a free seat for this browser, then signs up with it and confirms the email code. */
export async function passenger(
  t: Awaited<ReturnType<typeof testApp>>,
  b: Browser,
  name: string,
  opts: { dob?: string; number?: number; spot?: string; department?: string; showPublic?: boolean } = {},
) {
  const hold = await b.request('POST', '/api/v1/pods/hold', opts.number ? { number: opts.number } : { spot: opts.spot ?? 'surprise' });
  if (hold.statusCode !== 200) throw new Error(`hold failed: ${hold.body}`);
  const number = hold.json().hold.number as number;
  const res = await b.request('POST', '/api/v1/auth/signup', {
    username: name,
    email: `${name}@ark.test`,
    password: 'long enough pass',
    dob: opts.dob ?? '1999-01-01',
    acceptTerms: true,
    booking: { number, department: opts.department ?? 'medbay', showPublic: opts.showPublic ?? true },
  });
  if (res.statusCode !== 200) throw new Error(`signup failed: ${res.body}`);
  const ok = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code: t.mailer.lastCode() });
  if (ok.statusCode !== 200) throw new Error(`verify failed: ${ok.body}`);
  return { number, user: ok.json().user };
}

export async function testApp() {
  const config = await loadConfig({ NODE_ENV: 'test', DATABASE_PATH: ':memory:', WEB_ORIGINS: ORIGIN, HIBP_CHECK: 'false' });
  const mailer = new MemoryMailer();
  const built = await buildApp(config, { mailer });
  return { ...built, mailer };
}

/** A browser: keeps cookies like a real one and sends the CSRF header. */
export class Browser {
  private jar = new Map<string, string>();
  private csrf = '';
  private static seq = 0;
  /** Two letters, as Cloudflare would send them. */
  country?: string;
  readonly ip = `10.0.${Math.floor(Browser.seq / 250)}.${(Browser.seq++ % 250) + 1}`;
  constructor(private readonly app: FastifyInstance, readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0') {}

  private absorb(res: LightMyRequestResponse): void {
    for (const c of res.cookies as { name: string; value: string; maxAge?: number }[]) {
      if (c.value === '' || c.maxAge === 0) this.jar.delete(c.name);
      else this.jar.set(c.name, c.value);
    }
  }

  cookie(name: string): string | undefined {
    return this.jar.get(name);
  }

  dropCookie(name: string): void {
    this.jar.delete(name);
  }

  async request(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, body?: unknown) {
    if (method !== 'GET' && !this.csrf) {
      const r = await this.app.inject({ method: 'GET', url: '/api/v1/auth/csrf', remoteAddress: this.ip, cookies: Object.fromEntries(this.jar) });
      this.absorb(r);
      this.csrf = r.json<{ csrfToken: string }>().csrfToken;
    }
    const res = await this.app.inject({
      method,
      url,
      remoteAddress: this.ip,
      headers: { origin: ORIGIN, 'x-csrf-token': this.csrf, 'user-agent': this.userAgent, ...(this.country && { 'cf-ipcountry': this.country }) },
      cookies: Object.fromEntries(this.jar),
      ...(body !== undefined ? { payload: body as object } : {}),
    });
    this.absorb(res);
    return res;
  }
}
