import type { CookieSerializeOptions } from '@fastify/cookie';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AppConfig } from '../config/index.js';
import { ACCESS_TTL_SEC } from '../lib/tokens.js';

export const REFRESH_TTL_MS = 30 * 24 * 3600 * 1000;
const DEVICE_TTL_SEC = 400 * 24 * 3600; // browsers cap cookie lifetime at 400 days

/** One place for every cookie name, path and lifetime. */
export class Cookies {
  readonly device: string;
  readonly access: string;
  readonly refresh: string;
  readonly csrf: string;

  constructor(private readonly cfg: AppConfig) {
    const p = cfg.cookie.secure ? '__Secure-' : '';
    this.device = `${p}ark_dev`;
    this.access = `${p}ark_at`;
    this.refresh = `${p}ark_rt`;
    this.csrf = `${p}ark_csrf`;
  }

  private opts(path: string, maxAge: number): CookieSerializeOptions {
    return {
      path,
      maxAge,
      httpOnly: true,
      secure: this.cfg.cookie.secure,
      sameSite: 'lax',
      ...(this.cfg.cookie.domain ? { domain: this.cfg.cookie.domain } : {}),
    };
  }

  setDevice(reply: FastifyReply, token: string): void {
    reply.setCookie(this.device, token, this.opts('/api', DEVICE_TTL_SEC));
  }

  setSession(reply: FastifyReply, access: string, refresh?: string): void {
    reply.setCookie(this.access, access, this.opts('/api', ACCESS_TTL_SEC));
    if (refresh) reply.setCookie(this.refresh, refresh, this.opts('/api/v1/auth', REFRESH_TTL_MS / 1000));
  }

  clearSession(reply: FastifyReply): void {
    reply.clearCookie(this.access, this.opts('/api', 0));
    reply.clearCookie(this.refresh, this.opts('/api/v1/auth', 0));
  }

  setCsrf(reply: FastifyReply, token: string): void {
    reply.setCookie(this.csrf, token, this.opts('/api', 12 * 3600));
  }

  read(req: FastifyRequest, name: string): string | undefined {
    const v = req.cookies[name];
    return v && v.length <= 2048 ? v : undefined;
  }
}
