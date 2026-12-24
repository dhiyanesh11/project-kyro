import type { AppContext } from '../../context.js';
import { sha256 } from '../../lib/crypto.js';
import { inboxOf } from '../../lib/emailVault.js';

/** owner: sees everything and decides who else may. viewer: sees everything. Anyone else is told the page doesn't exist. */
export type Level = 'owner' | 'viewer';

/** How the owner's address is written in the settings, so the address itself isn't in the code. */
export const fingerprint = (email: string): string => sha256(`ark-dashboard:${inboxOf(email)}`).toString('hex');

export interface Person {
  id: string;
  email: string;
  addedAt: number;
  /** They have a confirmed account with this address, so they can open the page now. */
  hasAccount: boolean;
}

export const MAX_PEOPLE = 20;
const SEALED_FOR = 'dashboard';

export class DashboardAccess {
  private readonly q;

  constructor(private readonly ctx: AppContext) {
    const db = ctx.db;
    this.q = {
      user: db.prepare('SELECT email_hash AS hash, email_enc AS enc FROM users WHERE id = ? AND email_verified_at IS NOT NULL'),
      listed: db.prepare('SELECT 1 FROM dashboard_access WHERE email_hash = ?').pluck(),
      list: db.prepare(
        `SELECT a.email_hash AS hash, a.email_enc AS enc, a.added_at AS addedAt, u.id IS NOT NULL AS hasAccount
           FROM dashboard_access a LEFT JOIN users u ON u.email_hash = a.email_hash AND u.email_verified_at IS NOT NULL
          ORDER BY a.added_at`,
      ),
      count: db.prepare('SELECT COUNT(*) FROM dashboard_access').pluck(),
      add: db.prepare('INSERT OR IGNORE INTO dashboard_access (email_hash, email_enc, added_at) VALUES (?, ?, ?)'),
      remove: db.prepare('DELETE FROM dashboard_access WHERE email_hash = ?'),
    };
  }

  /** Looked up on every request, so removing somebody works at once. */
  levelOf(userId: string): Level | null {
    const user = this.q.user.get(userId) as { hash: Buffer; enc: Buffer } | undefined;
    if (!user) return null;
    if (this.isOwner(this.ctx.vault.open(user.enc, userId))) return 'owner';
    return this.q.listed.get(user.hash) ? 'viewer' : null;
  }

  isOwner = (email: string): boolean => fingerprint(email) === this.ctx.config.dashboardOwner;

  list(): Person[] {
    const rows = this.q.list.all() as { hash: Buffer; enc: Buffer; addedAt: number; hasAccount: number }[];
    return rows.map((r) => ({ id: r.hash.toString('hex'), email: this.ctx.vault.open(r.enc, SEALED_FOR), addedAt: r.addedAt, hasAccount: !!r.hasAccount }));
  }

  full = (): boolean => (this.q.count.get() as number) >= MAX_PEOPLE;

  /** False when they were on the list already. */
  add(email: string): boolean {
    return this.q.add.run(this.ctx.vault.index(email), this.ctx.vault.seal(email, SEALED_FOR), Date.now()).changes === 1;
  }

  remove = (id: string): boolean => this.q.remove.run(Buffer.from(id, 'hex')).changes === 1;
}
