import type { EmailVault } from '../lib/emailVault.js';
import type { DB } from './index.js';
import { getSetting, setSetting } from './settings.js';

const VERSION = '2';

/**
 * Runs once after the update that made aliases count as one inbox: gives every account its new
 * lookup value. This needs the email keys, so it can't be a plain SQL migration. If two older accounts
 * share an inbox, the first one keeps the address and the other still logs in by username.
 */
export function reindexEmails(db: DB, vault: EmailVault): { changed: number; shared: number } | null {
  if (getSetting(db, 'email_index') === VERSION) return null;
  const set = db.prepare('UPDATE users SET email_hash = ? WHERE id = ?');
  const owner = db.prepare('SELECT id FROM users WHERE email_hash = ?').pluck();
  let changed = 0;
  let shared = 0;
  db.transaction(() => {
    const users = db.prepare('SELECT id, email_hash, email_enc FROM users ORDER BY email_verified_at IS NULL, created_at, id').all() as { id: string; email_hash: Buffer; email_enc: Buffer }[];
    for (const u of users) {
      const next = vault.index(vault.open(u.email_enc, u.id));
      if (next.equals(u.email_hash)) continue;
      if (owner.get(next) !== undefined) {
        shared += 1;
        continue;
      }
      set.run(next, u.id);
      changed += 1;
    }
    setSetting(db, 'email_index', VERSION);
  })();
  return { changed, shared };
}
