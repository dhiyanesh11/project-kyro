import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parse } from '../../lib/errors.js';
import { deviceLabel } from '../../lib/userAgent.js';

const schema = z.object({
  message: z.string().max(300),
  page: z.string().max(120),
  kind: z.enum(['crash', 'webgl', 'load']),
});

/** Crash notes from visitors' browsers, written to the server log. No account, IP or storage involved. */
export async function reportRoutes(app: FastifyInstance) {
  app.post('/', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
    const r = parse(schema, req.body);
    // One line per report: a message cannot forge extra log lines.
    req.log.warn({ kind: r.kind, page: r.page.split('?')[0], browser: deviceLabel(req.headers['user-agent']), clientMessage: r.message.replace(/\s+/g, ' ') }, 'client report');
    return reply.status(204).send();
  });
}
