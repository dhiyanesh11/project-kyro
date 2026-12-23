import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { forgotSchema, loginSchema, otpResendSchema, otpVerifySchema, resetSchema, signupSchema } from '@ark/shared/schemas';
import type { AppContext } from '../../context.js';
import { randomToken } from '../../lib/crypto.js';
import { AppError, parse } from '../../lib/errors.js';
import { assertHuman } from '../../lib/turnstile.js';
import { makeAuthGuards, authOf } from '../../plugins/auth.js';
import type { Cookies } from '../../plugins/cookies.js';
import { deviceContext } from '../../plugins/device.js';
import type { PodService } from '../pods/service.js';
import { AuthService, type AuthResult, type IssuedSession, type RequestMeta } from './service.js';

const strict = (max: number, minutes: number) => ({ rateLimit: { max, timeWindow: `${minutes} minutes` } });
/** With the human check on, one shared mobile address may bring many real people. */
const SHARED_ADDRESS_FACTOR = 8;

export async function authRoutes(
  app: FastifyInstance,
  { ctx, cookies, pods }: { ctx: AppContext; cookies: Cookies; pods: PodService },
) {
  const service = new AuthService(ctx, pods);
  const crowd = ctx.config.turnstileSecret ? SHARED_ADDRESS_FACTOR : 1;
  const { requireAuth, optionalUser } = makeAuthGuards(ctx, cookies);

  const meta = (req: FastifyRequest, reply: FastifyReply): RequestMeta => deviceContext(req, reply, cookies, ctx.config);

  function sendSession(reply: FastifyReply, s: IssuedSession) {
    cookies.setSession(reply, s.access, s.refresh);
    return { next: 'session' as const, user: s.user };
  }

  function sendResult(reply: FastifyReply, r: AuthResult) {
    return r.kind === 'session' ? sendSession(reply, r.session) : r.body;
  }

  // Issues the double-submit CSRF token. The SPA keeps it in memory and echoes it in x-csrf-token.
  app.get('/csrf', async (req, reply) => {
    const existing = cookies.read(req, cookies.csrf);
    const token = existing ?? randomToken(24);
    if (!existing) cookies.setCsrf(reply, token);
    reply.header('cache-control', 'no-store');
    return { csrfToken: token };
  });

  app.post('/signup', { config: strict(5 * crowd, 10) }, async (req, reply) => {
    const input = parse(signupSchema, req.body);
    const m = meta(req, reply);
    if (await optionalUser(req)) throw new AppError(409, 'already_aboard', 'You’re logged in already. Log out first if someone else wants to board from here.');
    await assertHuman(ctx.config.turnstileSecret, input.turnstileToken, m.ip);
    return sendResult(reply, await service.signup(input, m));
  });

  app.post('/login', { config: strict(10 * crowd, 10) }, async (req, reply) => {
    const input = parse(loginSchema, req.body);
    const m = meta(req, reply);
    await assertHuman(ctx.config.turnstileSecret, input.turnstileToken, m.ip);
    return sendResult(reply, await service.login(input, m));
  });

  app.post('/otp/verify', { config: strict(15 * crowd, 10) }, async (req, reply) => {
    const { challengeId, code } = parse(otpVerifySchema, req.body);
    return sendSession(reply, await service.verifyOtp(challengeId, code, meta(req, reply)));
  });

  app.post('/otp/resend', { config: strict(5 * crowd, 10) }, async (req, reply) => {
    const { challengeId } = parse(otpResendSchema, req.body);
    return service.resend(challengeId, meta(req, reply));
  });

  app.post('/password/forgot', { config: strict(5 * crowd, 60) }, async (req, reply) => {
    const { email, turnstileToken } = parse(forgotSchema, req.body);
    const m = meta(req, reply);
    await assertHuman(ctx.config.turnstileSecret, turnstileToken, m.ip);
    return service.forgot(email, m);
  });

  app.post('/password/reset', { config: strict(10 * crowd, 10) }, async (req, reply) => {
    const { challengeId, code, password } = parse(resetSchema, req.body);
    return sendSession(reply, await service.reset(challengeId, code, password, meta(req, reply)));
  });

  app.post('/refresh', { config: strict(600, 10) }, async (req, reply) => {
    try {
      const s = await service.refresh(cookies.read(req, cookies.refresh));
      cookies.setSession(reply, s.access, s.refresh);
      return reply.status(204).send();
    } catch (err) {
      cookies.clearSession(reply);
      throw err;
    }
  });

  app.post('/logout', { preHandler: requireAuth }, async (req, reply) => {
    service.logout(authOf(req).sessionId);
    cookies.clearSession(reply);
    return reply.status(204).send();
  });

  app.post('/logout-all', { preHandler: requireAuth }, async (req, reply) => {
    service.logoutAll(authOf(req).userId);
    cookies.clearSession(reply);
    return reply.status(204).send();
  });

  app.get('/.well-known/jwks.json', async (_req, reply) => {
    reply.header('cache-control', 'public, max-age=3600');
    return ctx.tokens.jwks();
  });
}
