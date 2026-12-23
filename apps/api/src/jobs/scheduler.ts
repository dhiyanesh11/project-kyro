import type { AppContext } from '../context.js';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

/** Deletes expired auth artefacts and seat holds so the DB stays small and stale tokens can't linger. */
export function cleanup(ctx: AppContext, now = Date.now()): void {
  const db = ctx.db;
  db.transaction(() => {
    db.prepare('DELETE FROM otp_challenges WHERE expires_at < ?').run(now - DAY);
    db.prepare('DELETE FROM refresh_tokens WHERE expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)').run(now, now - DAY);
    db.prepare('DELETE FROM sessions WHERE expires_at < ? OR revoked_at < ?').run(now, now - 30 * DAY);
    db.prepare('DELETE FROM pod_holds WHERE expires_at < ?').run(now);
    // Accounts whose email was never confirmed hold no pod; drop them after a week.
    db.prepare('DELETE FROM users WHERE email_verified_at IS NULL AND created_at < ?').run(now - 7 * DAY);
    db.prepare('DELETE FROM audit_log WHERE created_at < ?').run(now - 180 * DAY);
  })();
}

export function startJobs(ctx: AppContext): () => void {
  const timer = setInterval(() => cleanup(ctx), HOUR);
  timer.unref();
  cleanup(ctx);
  return () => clearInterval(timer);
}
