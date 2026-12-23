import type { FastifyBaseLogger } from 'fastify';
import type { DB } from '../db/index.js';
import type { Mailer, MailMessage, MailPriority } from './mailer.js';

export interface MailProvider {
  name: string;
  mailer: Mailer;
  /** Messages per day; 0 = no cap. */
  dailyLimit: number;
}

/** Share of the day's allowance each kind of mail may use before it has to stop. */
const SHARE: Record<MailPriority, number> = { notice: 0.7, signup: 0.85, essential: 1 };

/** Thrown when every sender has used its allowance for this kind of mail. */
export class MailQuotaError extends Error {}

/**
 * Sends through the first provider that still has allowance left today and falls
 * through to the next one if it fails. Usage is kept in the database.
 */
export class MailRouter implements Mailer {
  private readonly read;
  private readonly add;

  constructor(
    db: DB,
    private readonly providers: MailProvider[],
    private readonly log: Pick<FastifyBaseLogger, 'warn' | 'error'>,
    private readonly now: () => number = Date.now,
  ) {
    this.read = db.prepare('SELECT sent FROM mail_usage WHERE day = ? AND provider = ?').pluck();
    this.add = db.prepare(
      `INSERT INTO mail_usage (day, provider, sent) VALUES (@day, @provider, MAX(@n, 0))
       ON CONFLICT (day, provider) DO UPDATE SET sent = MAX(sent + @n, 0)`,
    );
  }

  private day(): string {
    return new Date(this.now()).toISOString().slice(0, 10);
  }

  private count(p: MailProvider, n: number, day = this.day()): void {
    this.add.run({ day, provider: p.name, n });
  }

  private open(p: MailProvider, priority: MailPriority): boolean {
    if (!p.dailyLimit) return true;
    const sent = (this.read.get(this.day(), p.name) as number | undefined) ?? 0;
    return sent < Math.floor(p.dailyLimit * SHARE[priority]);
  }

  canSend(priority: MailPriority): boolean {
    return this.providers.some((p) => this.open(p, priority));
  }

  async send(msg: MailMessage, priority: MailPriority = 'essential'): Promise<void> {
    let lastError: Error | undefined;
    for (const p of this.providers) {
      if (!this.open(p, priority)) continue;
      const day = this.day();
      this.count(p, 1, day); // reserve first: a burst cannot slip past the cap
      try {
        await p.mailer.send(msg);
        return;
      } catch (err) {
        this.count(p, -1, day);
        lastError = err as Error;
        this.log.error({ provider: p.name, reason: lastError.message }, 'mail provider failed');
      }
    }
    if (lastError) throw lastError;
    this.log.warn({ priority }, 'daily mail allowance used up');
    throw new MailQuotaError('Daily mail allowance used up');
  }
}
