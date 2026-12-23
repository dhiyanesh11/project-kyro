import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { deleteAccountSchema } from '@ark/shared/schemas';
import type { AppContext } from '../../context.js';
import { audit } from '../../db/index.js';
import { Errors, parse } from '../../lib/errors.js';
import { verifyPassword } from '../../lib/password.js';
import { authOf, makeAuthGuards } from '../../plugins/auth.js';
import type { Cookies } from '../../plugins/cookies.js';
import { exportData, listDevices, loadMe, revokeDevice } from './service.js';

export async function meRoutes(app: FastifyInstance, { ctx, cookies }: { ctx: AppContext; cookies: Cookies }) {
  const { requireAuth } = makeAuthGuards(ctx, cookies);
  app.addHook('preHandler', requireAuth);
  app.addHook('onSend', async (_req, reply) => {
    reply.header('cache-control', 'no-store');
  });

  app.get('/', async (req) => {
    const me = loadMe(ctx, authOf(req).userId);
    if (!me) throw Errors.unauthorized();
    return me;
  });

  app.get('/devices', async (req) => listDevices(ctx, authOf(req).userId, cookies.read(req, cookies.device)));

  app.delete('/devices/:id', async (req, reply) => {
    const { id } = parse(z.object({ id: z.string().uuid() }), req.params);
    if (!revokeDevice(ctx, authOf(req).userId, id)) throw Errors.notFound('Device not found.');
    audit(ctx.db, authOf(req).userId, 'me.device_revoked', { device: id });
    return reply.status(204).send();
  });

  app.get('/export', async (req, reply) => {
    reply.header('content-disposition', 'attachment; filename="ark100k-my-data.json"');
    return exportData(ctx, authOf(req).userId);
  });

  app.delete('/', { config: { rateLimit: { max: 5, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const { password } = parse(deleteAccountSchema, req.body);
    const { userId } = authOf(req);
    const hash = ctx.db.prepare('SELECT password_hash FROM users WHERE id = ?').pluck().get(userId) as string | undefined;
    if (!(await verifyPassword(hash, password))) throw Errors.invalidCredentials();
    ctx.db.prepare('DELETE FROM users WHERE id = ?').run(userId); // cascades: devices, sessions, tokens, pod
    audit(ctx.db, null, 'me.account_deleted', { userId });
    ctx.events.emit('changed');
    cookies.clearSession(reply);
    return reply.status(204).send();
  });
}
