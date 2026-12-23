import { buildApp } from './app.js';
import { loadConfig } from './config/index.js';
import { startJobs } from './jobs/scheduler.js';

const config = await loadConfig();
const { app, ctx } = await buildApp(config);
const stopJobs = startJobs(ctx);

let closing = false;
async function shutdown(signal: string): Promise<void> {
  if (closing) return;
  closing = true;
  app.log.info({ signal }, 'shutting down');
  stopJobs();
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  await app.close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await app.listen({ host: config.host, port: config.port });
if (config.env === 'development') {
  app.log.info('Dev mode: OTP codes are printed here (no SMTP configured). Web: http://localhost:5173');
}
