import { DEPARTMENTS } from '@ark/shared';
import type { AppContext } from '../../context.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const CHART_DAYS = 30;
export const PAGE_SIZE = 50;

/** Everything on the page except the list. `tz` is the reader's clock, in minutes ahead of UTC: their midnight starts a new day. */
export function overview(ctx: AppContext, tz: number, now = Date.now()) {
  const one = (sql: string, ...args: unknown[]) => ctx.db.prepare(sql).pluck().get(...args) as number;
  const shift = tz * MINUTE;
  const today = Math.floor((now + shift) / DAY);
  const startOf = (day: number) => day * DAY - shift;

  const first = today - CHART_DAYS + 1;
  const counted = new Map(
    (
      ctx.db
        .prepare('SELECT CAST((email_verified_at + ?) / ? AS INTEGER) AS day, COUNT(*) AS n FROM users WHERE email_verified_at >= ? GROUP BY day')
        .all(shift, DAY, startOf(first)) as { day: number; n: number }[]
    ).map((r) => [r.day, r.n]),
  );
  const jobs = new Map(
    (ctx.db.prepare("SELECT department, COUNT(*) AS n FROM pods WHERE status = 'claimed' GROUP BY department").all() as { department: string | null; n: number }[]).map((r) => [r.department, r.n]),
  );
  const utcDay = new Date(now).toISOString().slice(0, 10);

  return {
    at: now,
    passengers: one("SELECT COUNT(*) FROM pods WHERE status = 'claimed'"),
    today: one('SELECT COUNT(*) FROM users WHERE email_verified_at >= ?', startOf(today)),
    week: one('SELECT COUNT(*) FROM users WHERE email_verified_at >= ?', startOf(today - 6)),
    active: one('SELECT COUNT(DISTINCT user_id) FROM sessions WHERE last_seen_at > ?', now - DAY),
    // The server deletes these after a week (jobs/scheduler.ts).
    unfinished: one('SELECT COUNT(*) FROM users WHERE email_verified_at IS NULL'),
    days: Array.from({ length: CHART_DAYS }, (_, i) => ({ day: new Date((first + i) * DAY).toISOString().slice(0, 10), n: counted.get(first + i) ?? 0 })),
    // Biggest first. No code: they haven't been on the site since countries are counted, or Cloudflare couldn't tell.
    countries: ctx.db
      .prepare("SELECT u.country AS code, COUNT(*) AS n FROM pods p JOIN users u ON u.id = p.user_id WHERE p.status = 'claimed' GROUP BY u.country ORDER BY u.country IS NULL, n DESC, u.country")
      .all() as { code: string | null; n: number }[],
    jobs: DEPARTMENTS.map((d) => ({ name: d.name, n: jobs.get(d.slug) ?? 0 })),
    mail: ctx.config.smtp.map((m, i) => ({
      sent: (ctx.db.prepare('SELECT sent FROM mail_usage WHERE day = ? AND provider = ?').pluck().get(utcDay, i ? 'second' : 'first') as number | undefined) ?? 0,
      limit: m.dailyLimit,
      second: i > 0,
    })),
  };
}

/** Newest first. Never an email address, and nothing about passwords. Who is under 18 is for the owner only. */
export function passengers(ctx: AppContext, search: string, page: number, { ages }: { ages: boolean }) {
  const text = search.trim().replace(/^@/, '');
  const pod = /^\d{1,6}$/.test(text) ? Number(text) : -1;
  const like = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  const from = `FROM users u LEFT JOIN pods p ON p.user_id = u.id WHERE (? = '' OR u.username LIKE ? ESCAPE '\\' OR p.number = ?)`;
  const jobName = new Map<string | null, string>(DEPARTMENTS.map((d) => [d.slug, d.name]));
  const rows = ctx.db
    .prepare(
      `SELECT u.username AS name, u.age_band = 'teen' AS teen, u.email_verified_at IS NOT NULL AS confirmed, u.created_at AS joined, u.country,
              p.number AS pod, p.department AS job, COALESCE(p.show_public, 0) AS shown,
              (SELECT MAX(s.last_seen_at) FROM sessions s WHERE s.user_id = u.id) AS seen
         ${from} ORDER BY u.created_at DESC, u.id LIMIT ? OFFSET ?`,
    )
    .all(text, like, pod, PAGE_SIZE, page * PAGE_SIZE) as { name: string; teen: number; confirmed: number; joined: number; country: string | null; pod: number | null; job: string | null; shown: number; seen: number | null }[];
  return {
    total: ctx.db.prepare(`SELECT COUNT(*) ${from}`).pluck().get(text, like, pod) as number,
    pageSize: PAGE_SIZE,
    people: rows.map((r) => ({ ...r, teen: ages && !!r.teen, confirmed: !!r.confirmed, shown: !!r.shown, job: jobName.get(r.job) ?? null })),
  };
}
