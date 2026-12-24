import type { DB } from '../../db/index.js';

export interface UserRow {
  id: string;
  username: string;
  email_enc: Buffer;
  password_hash: string;
  email_verified_at: number | null;
  role: 'crew' | 'mod' | 'admin';
  age_band: 'teen' | 'adult';
  created_at: number;
}

export interface DeviceRow {
  id: string;
  user_id: string;
  label: string;
  trusted_at: number | null;
  revoked_at: number | null;
  last_seen_at: number;
}

export interface ChallengeRow {
  id: string;
  user_id: string;
  purpose: 'verify_email' | 'new_device' | 'reset';
  device_token_hash: Buffer;
  code_hash: Buffer;
  attempts: number;
  sends: number;
  last_sent_at: number;
  expires_at: number;
  consumed_at: number | null;
}

export interface RefreshRow {
  id: string;
  session_id: string;
  expires_at: number;
  used_at: number | null;
  user_id: string;
  device_id: string;
  auth_at: number;
  role: string;
  session_expires_at: number;
  session_revoked_at: number | null;
}

function prepare(db: DB) {
  return {
    userById: db.prepare('SELECT * FROM users WHERE id = ?'),
    userByName: db.prepare('SELECT * FROM users WHERE username = ?'),
    userByEmail: db.prepare('SELECT * FROM users WHERE email_hash = ?'),
    nameTaken: db.prepare('SELECT 1 FROM users WHERE username = ?').pluck(),
    insertUser: db.prepare(
      `INSERT INTO users (id, username, email_hash, email_enc, password_hash, age_band, country, created_at)
       VALUES (@id, @username, @emailHash, @emailEnc, @passwordHash, @ageBand, @country, @now)`,
    ),
    verifyEmail: db.prepare('UPDATE users SET email_verified_at = ? WHERE id = ? AND email_verified_at IS NULL'),
    setPassword: db.prepare('UPDATE users SET password_hash = ? WHERE id = ?'),

    device: db.prepare('SELECT * FROM devices WHERE user_id = ? AND token_hash = ?'),
    insertDevice: db.prepare(
      `INSERT INTO devices (id, user_id, token_hash, label, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ),
    reviveDevice: db.prepare('UPDATE devices SET revoked_at = NULL, trusted_at = NULL, label = ?, last_seen_at = ? WHERE id = ?'),
    seenDevice: db.prepare('UPDATE devices SET last_seen_at = ?, label = ? WHERE id = ?'),
    deleteUnverified: db.prepare('DELETE FROM users WHERE id = ? AND email_verified_at IS NULL'),
    keepHold: db.prepare('UPDATE pod_holds SET user_id = NULL WHERE user_id = ? AND device_hash = ?'),
    pendingHere: db.prepare(
      `SELECT u.id FROM users u JOIN devices d ON d.user_id = u.id
        WHERE u.username = ? AND u.email_verified_at IS NULL AND d.token_hash = ?`,
    ).pluck(),
    trustDevice: db.prepare('UPDATE devices SET trusted_at = ? WHERE id = ?'),

    insertChallenge: db.prepare(
      `INSERT INTO otp_challenges (id, user_id, purpose, device_token_hash, code_hash, last_sent_at, expires_at, created_at)
       VALUES (@id, @userId, @purpose, @deviceTokenHash, @codeHash, @now, @expiresAt, @now)`,
    ),
    challenge: db.prepare('SELECT * FROM otp_challenges WHERE id = ?'),
    failAttempt: db.prepare('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?'),
    consume: db.prepare('UPDATE otp_challenges SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL'),
    resend: db.prepare(
      'UPDATE otp_challenges SET code_hash = ?, attempts = 0, sends = sends + 1, last_sent_at = ?, expires_at = ? WHERE id = ?',
    ),
    supersede: db.prepare(
      'UPDATE otp_challenges SET consumed_at = ? WHERE user_id = ? AND purpose = ? AND consumed_at IS NULL',
    ),

    insertSession: db.prepare(
      `INSERT INTO sessions (id, user_id, device_id, auth_at, created_at, last_seen_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ),
    revokeSession: db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL'),
    revokeUserSessions: db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL'),
    insertRefresh: db.prepare(
      'INSERT INTO refresh_tokens (id, session_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    ),
    refreshByHash: db.prepare(
      `SELECT r.id, r.session_id, r.expires_at, r.used_at,
              s.user_id, s.device_id, s.auth_at, s.expires_at AS session_expires_at, s.revoked_at AS session_revoked_at,
              u.role
         FROM refresh_tokens r
         JOIN sessions s ON s.id = r.session_id
         JOIN users u ON u.id = s.user_id
        WHERE r.token_hash = ?`,
    ),
    useRefresh: db.prepare('UPDATE refresh_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL'),
  };
}

/** All SQL for the auth module, prepared once. */
export class AuthRepo {
  private readonly q: ReturnType<typeof prepare>;

  constructor(readonly db: DB) {
    this.q = prepare(db);
  }

  userById = (id: string) => this.q.userById.get(id) as UserRow | undefined;
  userByName = (name: string) => this.q.userByName.get(name) as UserRow | undefined;
  userByEmail = (hash: Buffer) => this.q.userByEmail.get(hash) as UserRow | undefined;
  nameTaken = (name: string) => this.q.nameTaken.get(name) === 1;
  insertUser = (u: { id: string; username: string; emailHash: Buffer; emailEnc: Buffer; passwordHash: string; ageBand: string; country: string | null; now: number }) =>
    this.q.insertUser.run(u);
  verifyEmail = (id: string, now: number) => this.q.verifyEmail.run(now, id);
  setPassword = (id: string, hash: string) => this.q.setPassword.run(hash, id);

  /** Find or register this browser for the user. Revoked devices come back untrusted. */
  upsertDevice(userId: string, tokenHash: Buffer, label: string, newId: string, now: number): DeviceRow {
    const existing = this.q.device.get(userId, tokenHash) as DeviceRow | undefined;
    if (!existing) {
      this.q.insertDevice.run(newId, userId, tokenHash, label, now, now);
      return { id: newId, user_id: userId, label, trusted_at: null, revoked_at: null, last_seen_at: now };
    }
    if (existing.revoked_at) {
      this.q.reviveDevice.run(label, now, existing.id);
      return { ...existing, trusted_at: null, revoked_at: null, label, last_seen_at: now };
    }
    this.q.seenDevice.run(now, label, existing.id);
    return existing;
  }
  trustDevice = (id: string, now: number) => this.q.trustDevice.run(now, id);

  insertChallenge = (c: { id: string; userId: string; purpose: string; deviceTokenHash: Buffer; codeHash: Buffer; now: number; expiresAt: number }) =>
    this.q.insertChallenge.run(c);
  challenge = (id: string) => this.q.challenge.get(id) as ChallengeRow | undefined;
  failAttempt = (id: string) => this.q.failAttempt.run(id);
  consume = (id: string, now: number) => this.q.consume.run(now, id).changes === 1;
  /** Only ever removes accounts whose email was never confirmed. A seat held by this browser stays held. */
  deleteUnverified(id: string, deviceHash: Buffer): void {
    this.db.transaction(() => {
      this.q.keepHold.run(id, deviceHash);
      this.q.deleteUnverified.run(id);
    })();
  }
  /** An unconfirmed sign-up with this username, started in this same browser. */
  pendingHere = (username: string, deviceHash: Buffer) => this.q.pendingHere.get(username, deviceHash) as string | undefined;
  resendChallenge = (id: string, codeHash: Buffer, now: number, expiresAt: number) => this.q.resend.run(codeHash, now, expiresAt, id);
  supersede = (userId: string, purpose: string, now: number) => this.q.supersede.run(now, userId, purpose);

  insertSession = (id: string, userId: string, deviceId: string, authAt: number, now: number, expiresAt: number) =>
    this.q.insertSession.run(id, userId, deviceId, authAt, now, now, expiresAt);
  revokeSession = (id: string, now: number) => this.q.revokeSession.run(now, id);
  revokeUserSessions = (userId: string, now: number) => this.q.revokeUserSessions.run(now, userId);
  insertRefresh = (id: string, sessionId: string, hash: Buffer, now: number, expiresAt: number) =>
    this.q.insertRefresh.run(id, sessionId, hash, now, expiresAt);
  refreshByHash = (hash: Buffer) => this.q.refreshByHash.get(hash) as RefreshRow | undefined;
  useRefresh = (id: string, now: number) => this.q.useRefresh.run(now, id).changes === 1;
}
