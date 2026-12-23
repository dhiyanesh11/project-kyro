import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  TOTAL_PODS,
} from '@ark/shared';
import { claimSchema, holdSchema, moveSchema } from '@ark/shared/schemas';
import type { AppContext } from '../../context.js';
import { Errors, parse } from '../../lib/errors.js';
import { authOf, makeAuthGuards } from '../../plugins/auth.js';
import type { Cookies } from '../../plugins/cookies.js';
import { deviceContext } from '../../plugins/device.js';
import { loadMe } from '../me/service.js';
import type { PodService } from './service.js';

export async function podRoutes(app: FastifyInstance, { ctx, cookies, pods }: { ctx: AppContext; cookies: Cookies; pods: PodService }) {
  const { requireAuth } = makeAuthGuards(ctx, cookies);

  /** Signed-in user id if a valid session is present; holds work signed-out too. */
  async function optionalUser(req: FastifyRequest): Promise<string | null> {
    try {
      await requireAuth(req);
      return authOf(req).userId;
    } catch {
      return null;
    }
  }

  const me = (userId: string) => {
    const user = loadMe(ctx, userId);
    if (!user) throw Errors.unauthorized();
    return user;
  };

  app.get('/availability', { config: { rateLimit: { max: 400, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { near } = parse(z.object({ near: z.coerce.number().int().min(1).max(TOTAL_PODS) }), req.query);
    const d = deviceContext(req, reply, cookies, ctx.config);
    return { requested: near, nearestFree: pods.nearestFree(near, { userId: null, deviceHash: d.deviceHash }) };
  });

  app.get('/hold', async (req, reply) => {
    const d = deviceContext(req, reply, cookies, ctx.config);
    reply.header('cache-control', 'no-store');
    return { hold: pods.currentHold({ userId: await optionalUser(req), deviceHash: d.deviceHash }) };
  });

  app.post('/hold', { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (req, reply) => {
    const input = parse(holdSchema, req.body);
    const d = deviceContext(req, reply, cookies, ctx.config);
    return { hold: pods.hold(input, { userId: await optionalUser(req), deviceHash: d.deviceHash, ipHash: d.ipHash }) };
  });

  app.delete('/hold', async (req, reply) => {
    const d = deviceContext(req, reply, cookies, ctx.config);
    pods.releaseHold({ userId: await optionalUser(req), deviceHash: d.deviceHash });
    return reply.status(204).send();
  });

  app.post('/claim', { preHandler: requireAuth, config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, reply) => {
    const input = parse(claimSchema, req.body);
    const { userId } = authOf(req);
    const d = deviceContext(req, reply, cookies, ctx.config);
    pods.claim(userId, me(userId).ageBand, input, { userId, deviceHash: d.deviceHash });
    return me(userId);
  });

  app.post('/move', { preHandler: requireAuth, config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { number } = parse(moveSchema, req.body);
    const { userId } = authOf(req);
    const d = deviceContext(req, reply, cookies, ctx.config);
    pods.move(userId, number, { userId, deviceHash: d.deviceHash });
    return me(userId);
  });

  app.patch('/visibility', { preHandler: requireAuth }, async (req) => {
    const { showPublic } = parse(z.object({ showPublic: z.boolean() }), req.body);
    const { userId } = authOf(req);
    pods.setVisibility(userId, me(userId).ageBand, showPublic);
    return me(userId);
  });
}
