import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TOTAL_PODS, VISUAL_PODS } from '@ark/shared';
import type { AppContext } from '../../context.js';
import { Errors, parse } from '../../lib/errors.js';
import { clientIp, networkOf } from '../../plugins/security.js';
import type { Cookies } from '../../plugins/cookies.js';
import { existingDeviceHash } from '../../plugins/device.js';
import type { PodService } from '../pods/service.js';
import type { ShipService } from './service.js';
import type { ShipStream } from './stream.js';

/** Public, cacheable read endpoints. Cloudflare can cache these at the edge. */
export async function shipRoutes(
  app: FastifyInstance,
  { ctx, cookies, ship, pods, stream }: { ctx: AppContext; cookies: Cookies; ship: ShipService; pods: PodService; stream: ShipStream },
) {
  app.get('/status', async (_req, reply) => {
    reply.header('cache-control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=30');
    return ship.getStatus();
  });

  app.get('/pods', async (_req, reply) => {
    reply.header('cache-control', 'public, max-age=15, s-maxage=30, stale-while-revalidate=60');
    return reply.type('application/json; charset=utf-8').send(ship.getPodsJson());
  });

  app.get('/visual/:index', async (req, reply) => {
    const { index } = parse(z.object({ index: z.coerce.number().int().min(0).max(VISUAL_PODS - 1) }), req.params);
    // Personalised (your own hold) and changes by the second: never cached.
    reply.header('cache-control', 'no-store');
    const device = existingDeviceHash(req, cookies);
    const hold = device ? pods.currentHold({ userId: null, deviceHash: device }) : null;
    return ship.visualDetail(index, hold);
  });

  /** A shared boarding pass. Holds nothing that the seat map doesn't already show. */
  app.get('/pass/:pod', { config: { rateLimit: { max: 400, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { pod } = parse(z.object({ pod: z.coerce.number().int().min(1).max(TOTAL_PODS) }), req.params);
    const pass = pods.publicPass(pod);
    if (!pass) throw Errors.notFound('Nobody sleeps in this pod yet.');
    reply.header('cache-control', 'public, max-age=5, s-maxage=10');
    return pass;
  });

  app.get('/stream', { config: { rateLimit: { max: 200, timeWindow: '1 minute' } } }, async (req, reply) => {
    stream.open(req, reply, networkOf(clientIp(req, ctx.config.trustCloudflare)));
  });
}
