import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { adminShipSchema } from '@ark/shared/schemas';
import type { AppContext } from '../../context.js';
import { audit } from '../../db/index.js';
import { parse } from '../../lib/errors.js';
import { authOf, makeAuthGuards } from '../../plugins/auth.js';
import type { Cookies } from '../../plugins/cookies.js';
import type { ShipService } from '../ship/service.js';

export async function adminRoutes(
  app: FastifyInstance,
  { ctx, cookies, ship }: { ctx: AppContext; cookies: Cookies; ship: ShipService },
) {
  const { requireAdmin } = makeAuthGuards(ctx, cookies);
  app.addHook('preHandler', requireAdmin);

  app.post('/ship', async (req) => {
    const input = parse(adminShipSchema, req.body);
    ship.setDay(input.day);
    audit(ctx.db, authOf(req).userId, 'admin.ship', input);
    return ship.getStatus();
  });

  app.get('/audit', async (req) => {
    const { limit } = parse(z.object({ limit: z.coerce.number().int().min(1).max(500).default(100) }), req.query);
    return ctx.db
      .prepare('SELECT id, actor_id AS actorId, action, meta, created_at AS createdAt FROM audit_log ORDER BY id DESC LIMIT ?')
      .all(limit);
  });
}
