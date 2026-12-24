import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AppContext } from '../../context.js';
import { audit } from '../../db/index.js';
import { randomToken, sha256 } from '../../lib/crypto.js';
import { maskEmail } from '../../lib/emailVault.js';
import { AppError, Errors, parse } from '../../lib/errors.js';
import { verifyPassword } from '../../lib/password.js';
import { authOf, makeAuthGuards } from '../../plugins/auth.js';
import type { Cookies } from '../../plugins/cookies.js';
import { AuthRepo } from '../auth/repo.js';
import { REFRESH_RACE_GRACE_MS } from '../auth/service.js';
import { DashboardAccess, type Level, MAX_PEOPLE } from './access.js';
import { overview, passengers } from './numbers.js';
import { dashboardPage, dashboardPolicy } from './page.js';

/**
 * The owner's dashboard. The server hands out the page itself, so the public website has no trace of it.
 * Everyone who isn't on the list gets the same answer as for an address that doesn't exist, logged in or not.
 * It sits below /auth because the cookie that keeps people logged in is only sent there.
 */
export async function dashboardRoutes(app: FastifyInstance, { ctx, cookies }: { ctx: AppContext; cookies: Cookies }) {
  const access = new DashboardAccess(ctx);
  const repo = new AuthRepo(ctx.db);
  const { optionalUser } = makeAuthGuards(ctx, cookies);
  const passwordHash = ctx.db.prepare('SELECT password_hash FROM users WHERE id = ?').pluck();

  // The general limit adds headers that an unknown address doesn't have, so it stays off here.
  const config = { rateLimit: false as const };

  async function levelOf(req: FastifyRequest): Promise<Level | null> {
    const userId = await optionalUser(req);
    return userId ? access.levelOf(userId) : null;
  }

  /** For opening the page after a break: the 15-minute pass has run out, but the browser is still logged in. */
  function stillLoggedIn(req: FastifyRequest): boolean {
    const token = cookies.read(req, cookies.refresh);
    const row = token ? repo.refreshByHash(sha256(token)) : undefined;
    const now = Date.now();
    if (!row || row.session_revoked_at || row.session_expires_at < now || row.expires_at < now) return false;
    if (row.used_at && now - row.used_at > REFRESH_RACE_GRACE_MS) return false;
    return !!access.levelOf(row.user_id);
  }

  async function members(req: FastifyRequest): Promise<void> {
    if (!(await levelOf(req))) throw Errors.notFound();
  }
  async function owner(req: FastifyRequest): Promise<void> {
    if ((await levelOf(req)) !== 'owner') throw Errors.notFound();
  }

  app.get('/', { config }, async (req, reply) => {
    if (!(await levelOf(req)) && !stillLoggedIn(req)) throw Errors.notFound();
    const nonce = randomToken(18);
    return reply
      .header('content-type', 'text/html; charset=utf-8')
      .header('content-security-policy', dashboardPolicy(nonce))
      .header('referrer-policy', 'same-origin')
      .header('cache-control', 'no-store')
      .header('x-robots-tag', 'noindex, nofollow')
      .send(dashboardPage(nonce, ctx.config.webOrigins[0] ?? '/'));
  });

  app.get('/numbers', { config, preHandler: members }, async (req, reply) => {
    const { tz } = parse(z.object({ tz: z.coerce.number().int().min(-840).max(840).default(330) }), req.query);
    reply.header('cache-control', 'no-store');
    // Without this header Cloudflare isn't sending countries at all, and the page says how to switch it on.
    return { ...overview(ctx, tz), level: await levelOf(req), countriesOn: !ctx.config.trustCloudflare || 'cf-ipcountry' in req.headers };
  });

  app.get('/passengers', { config, preHandler: members }, async (req, reply) => {
    const { q, page } = parse(z.object({ q: z.string().max(40).default(''), page: z.coerce.number().int().min(0).max(5000).default(0) }), req.query);
    reply.header('cache-control', 'no-store');
    return passengers(ctx, q, page, { ages: (await levelOf(req)) === 'owner' });
  });

  app.get('/people', { config, preHandler: owner }, async (_req, reply) => {
    reply.header('cache-control', 'no-store');
    return { people: access.list() };
  });

  // Letting somebody in asks for the password again, so a phone or laptop left open can't do it.
  app.post('/people', { config, preHandler: [owner, app.rateLimit({ max: 10, timeWindow: '10 minutes' })] }, async (req) => {
    const { email, password } = parse(
      z.object({ email: z.string().trim().toLowerCase().max(254).email('That doesn’t look like an email address.'), password: z.string().min(1, 'Type your password.').max(200) }),
      req.body,
    );
    const { userId } = authOf(req);
    if (!(await verifyPassword(passwordHash.get(userId) as string | undefined, password))) throw new AppError(401, 'wrong_password', 'That’s not your password.');
    if (access.isOwner(email)) throw new AppError(409, 'owner', 'That’s your own address. You’re in already.');
    if (access.full()) throw new AppError(409, 'full', `The list is full: ${MAX_PEOPLE} people at most.`);
    if (!access.add(email)) throw new AppError(409, 'on_the_list', 'They’re on the list already.');
    audit(ctx.db, userId, 'dashboard.added', { who: maskEmail(email) });
    return { people: access.list() };
  });

  app.delete('/people/:id', { config, preHandler: owner }, async (req) => {
    const { id } = parse(z.object({ id: z.string().regex(/^[0-9a-f]{64}$/) }), req.params);
    if (access.remove(id)) audit(ctx.db, authOf(req).userId, 'dashboard.removed');
    return { people: access.list() };
  });
}
