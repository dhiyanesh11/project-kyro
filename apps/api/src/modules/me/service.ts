import type { DeviceInfo, MeUser } from '@ark/shared';
import type { AppContext } from '../../context.js';
import { deckOf } from '../../lib/decks.js';
import { maskEmail } from '../../lib/emailVault.js';
import { sha256 } from '../../lib/crypto.js';

interface Row {
  id: string;
  username: string;
  email_enc: Buffer;
  role: MeUser['role'];
  age_band: MeUser['ageBand'];
  created_at: number;
  boarding_no: number | null;
  pod: number | null;
  department: string | null;
  spot: string | null;
  show_public: number | null;
  claimed_at: number | null;
}

export function loadMe(ctx: AppContext, userId: string): MeUser | null {
  const row = ctx.db
    .prepare(
      `SELECT u.id, u.username, u.email_enc, u.role, u.age_band, u.created_at, u.boarding_no,
              p.number AS pod, p.department, p.spot, p.show_public, p.claimed_at
         FROM users u LEFT JOIN pods p ON p.user_id = u.id
        WHERE u.id = ?`,
    )
    .get(userId) as Row | undefined;
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    emailHint: maskEmail(ctx.vault.open(row.email_enc, row.id)),
    role: row.role,
    ageBand: row.age_band,
    createdAt: row.created_at,
    boardingNo: row.boarding_no,
    pod:
      row.pod === null
        ? null
        : {
            number: row.pod,
            deck: deckOf(row.pod),
            department: row.department ?? '',
            spot: row.spot,
            showPublic: row.show_public === 1,
            claimedAt: row.claimed_at ?? 0,
          },
  };
}

export function listDevices(ctx: AppContext, userId: string, deviceToken: string | undefined): DeviceInfo[] {
  const current = deviceToken ? sha256(deviceToken) : null;
  const rows = ctx.db
    .prepare(
      `SELECT id, label, token_hash, trusted_at, last_seen_at FROM devices
        WHERE user_id = ? AND revoked_at IS NULL ORDER BY last_seen_at DESC`,
    )
    .all(userId) as { id: string; label: string; token_hash: Buffer; trusted_at: number | null; last_seen_at: number }[];
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    current: current !== null && r.token_hash.equals(current),
    trustedAt: r.trusted_at,
    lastSeenAt: r.last_seen_at,
  }));
}

/** Untrusts the device and ends its sessions; next sign-in there needs a new OTP. */
export function revokeDevice(ctx: AppContext, userId: string, deviceId: string): boolean {
  const now = Date.now();
  return ctx.db.transaction(() => {
    const changed = ctx.db
      .prepare('UPDATE devices SET revoked_at = ?, trusted_at = NULL WHERE id = ? AND user_id = ? AND revoked_at IS NULL')
      .run(now, deviceId, userId).changes;
    ctx.db.prepare('UPDATE sessions SET revoked_at = ? WHERE device_id = ? AND revoked_at IS NULL').run(now, deviceId);
    return changed === 1;
  })();
}

/** Everything we hold about the user (right of access). */
export function exportData(ctx: AppContext, userId: string) {
  const me = loadMe(ctx, userId);
  const email = ctx.vault.open(
    ctx.db.prepare('SELECT email_enc FROM users WHERE id = ?').pluck().get(userId) as Buffer,
    userId,
  );
  return {
    exportedAt: new Date().toISOString(),
    account: { ...me, email, country: ctx.db.prepare('SELECT country FROM users WHERE id = ?').pluck().get(userId) },
    devices: listDevices(ctx, userId, undefined),
    activity: ctx.db
      .prepare('SELECT action, created_at FROM audit_log WHERE actor_id = ? ORDER BY id DESC LIMIT 200')
      .all(userId),
  };
}
