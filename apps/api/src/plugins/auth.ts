import type { FastifyRequest } from 'fastify';
import type { AppContext } from '../context.js';
import { AppError, Errors } from '../lib/errors.js';
import type { Cookies } from './cookies.js';
import { countryOf } from './security.js';

export interface AuthState {
  userId: string;
  sessionId: string;
  deviceId: string;
  role: 'crew' | 'mod' | 'admin';
  authAt: number;
}

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthState;
  }
}

const TOUCH_EVERY_MS = 5 * 60 * 1000;
const STEP_UP_SEC = 30 * 60;

/**
 * Verifies the access JWT, then checks the session row so a logout, device
 * revoke or password reset takes effect immediately, not after 15 minutes.
 */
export function makeAuthGuards(ctx: AppContext, cookies: Cookies) {
  const findSession = ctx.db.prepare(
    `SELECT s.id, s.device_id AS deviceId, s.last_seen_at AS lastSeen, u.role, u.country
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.user_id = ? AND s.revoked_at IS NULL AND s.expires_at > ?`,
  );
  const touch = ctx.db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?');
  const moved = ctx.db.prepare('UPDATE users SET country = ? WHERE id = ?');

  async function requireAuth(req: FastifyRequest): Promise<void> {
    const token = cookies.read(req, cookies.access);
    const claims = token ? await ctx.tokens.verify(token) : null;
    if (!claims) throw Errors.unauthorized();
    const now = Date.now();
    const row = findSession.get(claims.sid, claims.sub, now) as
      | { id: string; deviceId: string; lastSeen: number; role: AuthState['role']; country: string | null }
      | undefined;
    if (!row) throw Errors.unauthorized();
    if (now - row.lastSeen > TOUCH_EVERY_MS) touch.run(now, row.id);
    const country = countryOf(req, ctx.config);
    if (country && country !== row.country) moved.run(country, claims.sub);
    req.auth = { userId: claims.sub, sessionId: row.id, deviceId: row.deviceId, role: row.role, authAt: claims.authAt };
  }

  /** Signed-in user id if a valid session is present. For routes that also work signed out. */
  async function optionalUser(req: FastifyRequest): Promise<string | null> {
    try {
      await requireAuth(req);
      return req.auth!.userId;
    } catch (err) {
      if (err instanceof AppError && err.status === 401) return null;
      throw err;
    }
  }

  /** Admin routes: role check plus a password/OTP proof within the last 30 minutes. */
  async function requireAdmin(req: FastifyRequest): Promise<void> {
    await requireAuth(req);
    const auth = req.auth!;
    if (auth.role !== 'admin') throw Errors.forbidden();
    if (Date.now() / 1000 - auth.authAt > STEP_UP_SEC) {
      throw Errors.forbidden('Sign in again to use admin tools.');
    }
  }

  return { requireAuth, optionalUser, requireAdmin };
}

export function authOf(req: FastifyRequest): AuthState {
  if (!req.auth) throw Errors.unauthorized();
  return req.auth;
}
