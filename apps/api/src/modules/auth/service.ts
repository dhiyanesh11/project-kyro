import { randomUUID } from 'node:crypto';
import { type AuthNext, type LoginInput, type MeUser, MIN_ACCOUNT_AGE, type OtpPurpose, type SignupInput } from '@ark/shared';
import type { AppContext } from '../../context.js';
import { audit } from '../../db/index.js';
import { hmac, otpCode, randomToken, safeEqual, sha256 } from '../../lib/crypto.js';
import { acceptsMail } from '../../lib/emailDomain.js';
import { maskEmail } from '../../lib/emailVault.js';
import { AppError, Errors } from '../../lib/errors.js';
import { FailureLimiter } from '../../lib/failureLimiter.js';
import { type MailPriority, Templates } from '../../lib/mailer.js';
import { MailQuotaError } from '../../lib/mailRouter.js';
import { hashPassword, isBreachedPassword, verifyPassword } from '../../lib/password.js';
import { deviceLabel } from '../../lib/userAgent.js';
import { REFRESH_TTL_MS } from '../../plugins/cookies.js';
import { AuthRepo, type UserRow } from './repo.js';
import { loadMe } from '../me/service.js';
import type { PodService } from '../pods/service.js';
import type { DeviceContext } from '../../plugins/device.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_SENDS = 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const SESSION_ABSOLUTE_MS = 90 * 24 * 3600 * 1000;
/** Two tabs refreshing at once is normal; treat a reuse inside this window as benign. */
export const REFRESH_RACE_GRACE_MS = 15 * 1000;

export type RequestMeta = DeviceContext;

export interface IssuedSession {
  access: string;
  refresh?: string;
  user: MeUser;
}

export type AuthResult = { kind: 'otp'; body: AuthNext } | { kind: 'session'; session: IssuedSession };

const REASONS: Record<OtpPurpose, string> = {
  verify_email: 'Welcome aboard! Confirm your email to finish boarding.',
  new_device: 'Someone (hopefully you) is signing in to ARK-100K from a new device.',
  reset: 'Use this code to reset your ARK-100K password.',
};

export function ageBand(dob: string, now = new Date()): 'blocked' | 'teen' | 'adult' {
  const [y, m, d] = dob.split('-').map(Number) as [number, number, number];
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d)) age -= 1;
  return age < MIN_ACCOUNT_AGE ? 'blocked' : age < 18 ? 'teen' : 'adult';
}

export class AuthService {
  readonly repo: AuthRepo;
  private readonly loginFailures = new FailureLimiter(8, 15 * 60 * 1000);
  /** Many phones share one address, so an address is judged by its wrong passwords, not by its sign-ins. */
  private readonly addressFailures = new FailureLimiter(40, 15 * 60 * 1000);

  constructor(
    private readonly ctx: AppContext,
    private readonly pods: PodService,
  ) {
    this.repo = new AuthRepo(ctx.db);
  }

  private codeHash(challengeId: string, code: string): Buffer {
    return hmac(this.ctx.config.otpPepper, `${challengeId}:${code}`);
  }

  private async assertStrongPassword(password: string): Promise<void> {
    if (this.ctx.config.hibpCheck && (await isBreachedPassword(password))) {
      throw new AppError(400, 'invalid_input', 'Please fix the highlighted fields.', {
        password: 'This password appeared in a data breach. Choose another.',
      });
    }
  }

  private emailOf(user: UserRow): string {
    return this.ctx.vault.open(user.email_enc, user.id);
  }

  /** Notices are best effort. Codes are not: without one nobody can continue, so that failure is reported. */
  private async mail(to: string, msg: ReturnType<typeof Templates.otp>, priority: MailPriority = 'notice'): Promise<void> {
    try {
      await this.ctx.mailer.send({ to, ...msg }, priority);
    } catch (err) {
      if (priority === 'notice') return;
      if (err instanceof MailQuotaError) throw this.noCodesLeft();
      throw new AppError(503, 'mail_failed', 'We could not send the email just now. Wait a minute and try again.');
    }
  }

  private noCodesLeft(): AppError {
    const now = new Date();
    const reset = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const wait = Math.ceil((reset - now.getTime()) / 1000);
    const hours = Math.max(1, Math.round(wait / 3600));
    return new AppError(503, 'mail_quota', `We’ve sent every boarding code we can today. New ones start in about ${hours} ${hours === 1 ? 'hour' : 'hours'}.`, undefined, wait);
  }

  private async startChallenge(user: UserRow, purpose: OtpPurpose, meta: RequestMeta): Promise<AuthResult> {
    const now = Date.now();
    const id = randomUUID();
    const code = otpCode();
    this.ctx.db.transaction(() => {
      this.repo.supersede(user.id, purpose, now);
      this.repo.insertChallenge({
        id,
        userId: user.id,
        purpose,
        deviceTokenHash: meta.deviceHash,
        codeHash: this.codeHash(id, code),
        now,
        expiresAt: now + OTP_TTL_MS,
      });
    })();
    const email = this.emailOf(user);
    if (purpose === 'verify_email') this.pods.extendBooking(user.id);
    const context = purpose === 'new_device' ? `Device: ${deviceLabel(meta.userAgent)}` : undefined;
    await this.mail(email, Templates.otp(code, REASONS[purpose], OTP_TTL_MS / 60_000, context), purpose === 'verify_email' ? 'signup' : 'essential');
    return {
      kind: 'otp',
      body: { next: 'otp', challengeId: id, purpose, emailHint: maskEmail(email), ...(this.ctx.config.showCodes ? { devCode: code } : {}) },
    };
  }

  /** A challenge id that looks real but can never verify: hides whether an email is registered. */
  private decoy(email: string, purpose: OtpPurpose): Extract<AuthResult, { kind: 'otp' }> {
    return { kind: 'otp', body: { next: 'otp', challengeId: randomUUID(), purpose, emailHint: maskEmail(email) } };
  }

  async signup(input: SignupInput, meta: RequestMeta): Promise<AuthResult> {
    const band = ageBand(input.dob);
    if (band === 'blocked') {
      throw new AppError(403, 'age_blocked', `You need to be ${MIN_ACCOUNT_AGE} or older to create an account. You can still explore the ship!`);
    }
    // Say so before asking someone to fill everything in again tomorrow.
    if (this.ctx.mailer.canSend?.('signup') === false) throw this.noCodesLeft();
    if (this.ctx.config.emailDomainCheck && !(await acceptsMail(input.email))) {
      throw new AppError(400, 'invalid_input', 'Please fix the highlighted fields.', { email: 'This address can’t receive email. Check the part after the @.' });
    }
    // Someone who never entered their code can start again with the same email.
    const unfinished = this.repo.userByEmail(this.ctx.vault.index(input.email));
    if (unfinished && !unfinished.email_verified_at) this.repo.deleteUnverified(unfinished.id, meta.deviceHash);
    // A mistyped email: the same browser may use its username again with the right one.
    const mistyped = this.repo.pendingHere(input.username, meta.deviceHash);
    if (mistyped) this.repo.deleteUnverified(mistyped, meta.deviceHash);
    if (this.repo.nameTaken(input.username)) {
      throw new AppError(409, 'invalid_input', 'Please fix the highlighted fields.', { username: 'That username is taken' });
    }
    await this.assertStrongPassword(input.password);
    // The seat must still be free for this browser before an account is made for it.
    this.pods.assertBookable(input.booking.number, { userId: null, deviceHash: meta.deviceHash });

    const emailHash = this.ctx.vault.index(input.email);
    const existing = this.repo.userByEmail(emailHash);
    if (existing) {
      await this.mail(input.email, Templates.notice(
        'Sign-up attempt',
        `Someone tried to create an ARK-100K account with this email. You already have one: @${existing.username}. If you forgot your password, use "Forgot password" on the sign-in page.`,
      ));
      return this.decoy(input.email, 'verify_email');
    }

    const id = randomUUID();
    const now = Date.now();
    const passwordHash = await hashPassword(input.password);
    try {
      this.ctx.db.transaction(() => {
        this.repo.insertUser({
          id,
          username: input.username,
          emailHash,
          emailEnc: this.ctx.vault.seal(input.email, id),
          passwordHash,
          ageBand: band,
          country: meta.country,
          now,
        });
        this.repo.upsertDevice(id, meta.deviceHash, deviceLabel(meta.userAgent), randomUUID(), now);
      })();
    } catch (err) {
      if ((err as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AppError(409, 'invalid_input', 'Please fix the highlighted fields.', { username: 'That username is taken' });
      }
      throw err;
    }
    this.pods.attachBooking(id, input.booking, band, { userId: null, deviceHash: meta.deviceHash, ipHash: meta.ipHash });
    audit(this.ctx.db, id, 'auth.signup', { ip: meta.ip, pod: input.booking.number });
    return this.startChallenge(this.repo.userById(id)!, 'verify_email', meta);
  }

  async login(input: LoginInput, meta: RequestMeta): Promise<AuthResult> {
    const byEmail = input.identifier.includes('@');
    // Counted per inbox, so other spellings of the same address don't give extra tries.
    const key = (byEmail ? this.ctx.vault.index(input.identifier) : sha256(input.identifier)).toString('base64');
    const wait = this.loginFailures.retryAfter(key);
    if (wait) throw Errors.tooMany(wait, 'Too many failed sign-ins for this account. Try again later.');
    const address = meta.ipHash.toString('base64');
    const addressWait = this.addressFailures.retryAfter(address);
    if (addressWait) throw Errors.tooMany(addressWait, 'Too many failed sign-ins from this network. Try again later.');

    const user = byEmail
      ? this.repo.userByEmail(this.ctx.vault.index(input.identifier))
      : this.repo.userByName(input.identifier);
    const ok = await verifyPassword(user?.password_hash, input.password);
    if (!user || !ok) {
      this.loginFailures.fail(key);
      this.addressFailures.fail(address);
      audit(this.ctx.db, user?.id ?? null, 'auth.login_failed', { ip: meta.ip });
      throw Errors.invalidCredentials();
    }
    this.loginFailures.clear(key);

    const now = Date.now();
    const device = this.repo.upsertDevice(user.id, meta.deviceHash, deviceLabel(meta.userAgent), randomUUID(), now);
    if (!user.email_verified_at) {
      // Account made but code never entered: the booking hold follows the account.
      return this.startChallenge(user, 'verify_email', meta);
    }
    if (!device.trusted_at || this.ctx.config.codeOnEveryLogin) {
      audit(this.ctx.db, user.id, 'auth.new_device', { ip: meta.ip, device: device.label });
      return this.startChallenge(user, 'new_device', meta);
    }
    audit(this.ctx.db, user.id, 'auth.login', { ip: meta.ip });
    return { kind: 'session', session: await this.issueSession(user, device.id) };
  }

  /** Validates code + binding to this browser. Returns the challenge on success. */
  private checkChallenge(challengeId: string, code: string, meta: RequestMeta) {
    const c = this.repo.challenge(challengeId);
    const now = Date.now();
    if (!c || c.consumed_at || c.expires_at < now || !safeEqual(c.device_token_hash, meta.deviceHash)) {
      throw Errors.invalidCode();
    }
    if (c.attempts >= OTP_MAX_ATTEMPTS) {
      this.repo.consume(c.id, now);
      throw new AppError(429, 'too_many_attempts', 'Too many wrong codes. Start again to get a new one.');
    }
    if (!safeEqual(c.code_hash, this.codeHash(c.id, code))) {
      this.repo.failAttempt(c.id);
      throw Errors.invalidCode();
    }
    if (!this.repo.consume(c.id, now)) throw Errors.invalidCode(); // lost a double-submit race
    return c;
  }

  async verifyOtp(challengeId: string, code: string, meta: RequestMeta): Promise<IssuedSession> {
    const c = this.checkChallenge(challengeId, code, meta);
    if (c.purpose === 'reset') throw Errors.invalidCode();
    const now = Date.now();
    const user = this.repo.userById(c.user_id);
    if (!user) throw Errors.invalidCode();
    const device = this.repo.upsertDevice(user.id, meta.deviceHash, deviceLabel(meta.userAgent), randomUUID(), now);
    this.ctx.db.transaction(() => {
      if (c.purpose === 'verify_email') this.repo.verifyEmail(user.id, now);
      this.repo.trustDevice(device.id, now);
    })();
    if (c.purpose === 'verify_email') this.pods.completeBooking(user.id);
    audit(this.ctx.db, user.id, `auth.otp_${c.purpose}`, { ip: meta.ip, device: device.label });
    return this.issueSession(user, device.id);
  }

  async resend(challengeId: string, meta: RequestMeta): Promise<{ devCode?: string }> {
    const c = this.repo.challenge(challengeId);
    const now = Date.now();
    if (!c || c.consumed_at || !safeEqual(c.device_token_hash, meta.deviceHash)) return {}; // silent: no oracle
    const wait = c.last_sent_at + OTP_RESEND_COOLDOWN_MS - now;
    if (wait > 0) throw Errors.tooMany(Math.ceil(wait / 1000), 'Wait a moment before asking for another code.');
    if (c.sends >= OTP_MAX_SENDS) throw Errors.tooMany(3600, 'Too many codes sent. Start again later.');
    const user = this.repo.userById(c.user_id);
    if (!user) return {};
    const code = otpCode();
    this.repo.resendChallenge(c.id, this.codeHash(c.id, code), now, now + OTP_TTL_MS);
    if (c.purpose === 'verify_email') this.pods.extendBooking(user.id);
    await this.mail(this.emailOf(user), Templates.otp(code, REASONS[c.purpose], OTP_TTL_MS / 60_000), c.purpose === 'verify_email' ? 'signup' : 'essential');
    return this.ctx.config.showCodes ? { devCode: code } : {};
  }

  async forgot(email: string, meta: RequestMeta): Promise<AuthNext> {
    const user = this.repo.userByEmail(this.ctx.vault.index(email));
    if (!user) return this.decoy(email, 'reset').body;
    const result = await this.startChallenge(user, 'reset', meta);
    return (result as Extract<AuthResult, { kind: 'otp' }>).body;
  }

  async reset(challengeId: string, code: string, password: string, meta: RequestMeta): Promise<IssuedSession> {
    await this.assertStrongPassword(password);
    const c = this.checkChallenge(challengeId, code, meta);
    if (c.purpose !== 'reset') throw Errors.invalidCode();
    const user = this.repo.userById(c.user_id);
    if (!user) throw Errors.invalidCode();
    const now = Date.now();
    const hash = await hashPassword(password);
    const device = this.repo.upsertDevice(user.id, meta.deviceHash, deviceLabel(meta.userAgent), randomUUID(), now);
    this.ctx.db.transaction(() => {
      this.repo.setPassword(user.id, hash);
      this.repo.revokeUserSessions(user.id, now);
      this.repo.verifyEmail(user.id, now); // receiving the code proves the address
      this.repo.trustDevice(device.id, now);
    })();
    audit(this.ctx.db, user.id, 'auth.password_reset', { ip: meta.ip });
    await this.mail(this.emailOf(user), Templates.notice(
      'Password changed',
      'Your ARK-100K password was just changed and every other device was signed out. If this wasn’t you, reset it again now.',
    ));
    return this.issueSession({ ...user, email_verified_at: user.email_verified_at ?? now }, device.id);
  }

  async issueSession(user: UserRow, deviceId: string): Promise<IssuedSession> {
    const now = Date.now();
    const sessionId = randomUUID();
    const refresh = randomToken(32);
    const authAt = Math.floor(now / 1000);
    this.ctx.db.transaction(() => {
      this.repo.insertSession(sessionId, user.id, deviceId, authAt, now, now + SESSION_ABSOLUTE_MS);
      this.repo.insertRefresh(randomUUID(), sessionId, sha256(refresh), now, now + REFRESH_TTL_MS);
    })();
    const access = await this.ctx.tokens.sign({ sub: user.id, sid: sessionId, role: user.role, authAt });
    return { access, refresh, user: loadMe(this.ctx, user.id)! };
  }

  /**
   * Rotates the refresh token. Presenting an already-used token outside the
   * race window means it was stolen: the whole session is revoked.
   */
  async refresh(token: string | undefined): Promise<Omit<IssuedSession, 'user'>> {
    if (!token) throw Errors.unauthorized();
    const row = this.repo.refreshByHash(sha256(token));
    const now = Date.now();
    if (!row || row.session_revoked_at || row.session_expires_at < now || row.expires_at < now) throw Errors.unauthorized();

    const claims = { sub: row.user_id, sid: row.session_id, role: row.role, authAt: row.auth_at };
    if (row.used_at) {
      if (now - row.used_at < REFRESH_RACE_GRACE_MS) return { access: await this.ctx.tokens.sign(claims) };
      this.repo.revokeSession(row.session_id, now);
      audit(this.ctx.db, row.user_id, 'auth.refresh_reuse', { session: row.session_id });
      const user = this.repo.userById(row.user_id);
      if (user) {
        await this.mail(this.emailOf(user), Templates.notice(
          'Sign-in blocked',
          'We saw an old sign-in token being reused, so we signed that device out to protect your pod. If you were not expecting this, change your password.',
        ));
      }
      throw Errors.unauthorized();
    }
    if (!this.repo.useRefresh(row.id, now)) return { access: await this.ctx.tokens.sign(claims) };
    const next = randomToken(32);
    this.repo.insertRefresh(randomUUID(), row.session_id, sha256(next), now, Math.min(now + REFRESH_TTL_MS, row.session_expires_at));
    return { access: await this.ctx.tokens.sign(claims), refresh: next };
  }

  logout(sessionId: string): void {
    this.repo.revokeSession(sessionId, Date.now());
  }

  logoutAll(userId: string): void {
    this.repo.revokeUserSessions(userId, Date.now());
    audit(this.ctx.db, userId, 'auth.logout_all');
  }
}
