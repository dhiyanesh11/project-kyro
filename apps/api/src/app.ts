import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config/index.js';
import type { AppContext, ShipEvents } from './context.js';
import { reindexEmails } from './db/emailIndex.js';
import { openDatabase } from './db/index.js';
import { EmailVault } from './lib/emailVault.js';
import { ConsoleMailer, type Mailer, SmtpMailer } from './lib/mailer.js';
import { MailRouter } from './lib/mailRouter.js';
import { TokenService } from './lib/tokens.js';
import { adminRoutes } from './modules/admin/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { dashboardRoutes } from './modules/dashboard/routes.js';
import { meRoutes } from './modules/me/routes.js';
import { podRoutes } from './modules/pods/routes.js';
import { PodService } from './modules/pods/service.js';
import { reportRoutes } from './modules/report/routes.js';
import { shipRoutes } from './modules/ship/routes.js';
import { ShipService } from './modules/ship/service.js';
import { ShipStream } from './modules/ship/stream.js';
import { Cookies } from './plugins/cookies.js';
import security from './plugins/security.js';

export interface BuiltApp {
  app: FastifyInstance;
  ctx: AppContext;
  ship: ShipService;
  pods: PodService;
}

export async function buildApp(config: AppConfig, deps: { mailer?: Mailer } = {}): Promise<BuiltApp> {
  const app = Fastify({
    logger: {
      level: config.env === 'test' ? 'silent' : config.logLevel,
      redact: {
        paths: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]', '*.password', '*.code'],
        censor: '[redacted]',
      },
      ...(config.env === 'development'
        ? { transport: { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname,reqId,req,res,responseTime' } } }
        : {}),
    },
    bodyLimit: 16 * 1024,
    trustProxy: false,
    requestTimeout: 15_000,
    connectionTimeout: 0, // SSE connections are long-lived; idle sockets are capped by keepAliveTimeout
    keepAliveTimeout: 65_000,
    return503OnClosing: true,
    genReqId: () => randomUUID(),
  });

  const db = openDatabase(config.databasePath);
  const ctx: AppContext = {
    config,
    db,
    tokens: await TokenService.create(config.jwt.privateJwk, config.jwt.issuer, config.jwt.audience),
    vault: new EmailVault(config.emailEncKey, config.emailHmacKey),
    mailer:
      deps.mailer ??
      (config.smtp.length
        ? new MailRouter(db, config.smtp.map((c, i) => ({ name: i ? 'second' : 'first', mailer: new SmtpMailer(c), dailyLimit: c.dailyLimit })), app.log)
        : new ConsoleMailer(app.log)),
    events: new EventEmitter<ShipEvents>(),
  };
  const reindexed = reindexEmails(db, ctx.vault);
  if (reindexed && (reindexed.changed || reindexed.shared)) app.log.info(reindexed, 'email lookup updated');
  const cookies = new Cookies(config);
  const ship = new ShipService(ctx);
  const pods = new PodService(ctx);
  const stream = new ShipStream(ctx, ship);

  await app.register(security, { config, cookies });

  app.get('/healthz', async () => {
    db.prepare('SELECT 1').get();
    return { ok: true, sse: stream.size };
  });

  await app.register(
    async (api) => {
      await api.register(authRoutes, { prefix: '/auth', ctx, cookies, pods });
      await api.register(dashboardRoutes, { prefix: '/auth/control', ctx, cookies });
      await api.register(meRoutes, { prefix: '/me', ctx, cookies });
      await api.register(podRoutes, { prefix: '/pods', ctx, cookies, pods });
      await api.register(shipRoutes, { prefix: '/ship', ctx, cookies, ship, pods, stream });
      await api.register(reportRoutes, { prefix: '/report' });
      await api.register(adminRoutes, { prefix: '/admin', ctx, cookies, ship });
    },
    { prefix: '/api/v1' },
  );

  app.addHook('onClose', async () => {
    stream.close();
    db.close();
  });

  return { app, ctx, ship, pods };
}
