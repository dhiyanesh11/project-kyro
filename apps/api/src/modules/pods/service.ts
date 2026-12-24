import { randomInt } from 'node:crypto';
import {
  type BookingInput,
  HOLD_MINUTES,
  type HoldInfo,
  type HoldInput,
  LORE_PODS,
  type NextDoor,
  POD_069,
  type PublicPass,
  TOTAL_PODS,
  VISUAL_PODS,
  VISUAL_TAG,
  formatPod,
  podRangeOfVisual,
} from '@ark/shared';
import layout from '@ark/shared/podLayout';
import { deckOf } from '../../lib/decks.js';
import type { AppContext } from '../../context.js';
import { audit } from '../../db/index.js';
import { AppError } from '../../lib/errors.js';
import { safeEqual } from '../../lib/crypto.js';

const visualTags = (layout as { pods: number[][] }).pods.map((p) => p[3] ?? 0);
if (visualTags.length !== VISUAL_PODS) throw new Error('podLayout.json does not match VISUAL_PODS');
const visualsWithTag = (tag: number) => visualTags.flatMap((t, i) => (t === tag ? [i] : []));
const WINDOW_VISUALS = visualsWithTag(VISUAL_TAG.window);
const ENGINE_VISUALS = visualsWithTag(VISUAL_TAG.engine);

const HOLD_MS = HOLD_MINUTES * 60_000;
/** A booking in progress (sign-up + email code) keeps its seat a little longer. */
const BOOKING_HOLD_MS = 15 * 60_000;
/** One browser holds one seat; this only stops scripts, and leaves room for phones that share a carrier address. */
const MAX_HOLDS_PER_IP = 60;

interface HoldRow {
  number: number;
  device_hash: Buffer;
  user_id: string | null;
  department: string | null;
  show_public: number;
  expires_at: number;
}

export interface Who {
  userId: string | null;
  deviceHash: Buffer;
  ipHash?: Buffer;
}

const alreadyAboard = () => new AppError(409, 'already_claimed', 'You already have a pod. It’s one pod per passenger, and it can’t be changed.');

/** `closest` goes along as a field, so that the page can offer it with one tap. */
const taken = (n: number, closest: number | null) =>
  new AppError(
    409,
    'pod_taken',
    n in LORE_PODS ? `Pod ${formatPod(n)}? Already taken. Of course.` : `Someone else has pod ${formatPod(n)}.${closest ? ` The closest free one is ${formatPod(closest)}.` : ''}`,
    closest ? { closest: String(closest) } : undefined,
  );

/**
 * Seats work like stadium tickets: tap → a short hold for this browser → book.
 * Every mutation runs inside a synchronous better-sqlite3 transaction, so a
 * check-then-write can never interleave; PK/UNIQUE constraints are the backstop.
 */
export class PodService {
  private readonly q;

  constructor(private readonly ctx: AppContext) {
    const db = ctx.db;
    this.q = {
      purge: db.prepare('DELETE FROM pod_holds WHERE expires_at < ?'),
      claimed: db.prepare('SELECT 1 FROM pods WHERE number = ?').pluck(),
      hold: db.prepare('SELECT * FROM pod_holds WHERE number = ?'),
      holdOfDevice: db.prepare('SELECT * FROM pod_holds WHERE device_hash = ?'),
      holdOfUser: db.prepare('SELECT * FROM pod_holds WHERE user_id = ?'),
      dropDevice: db.prepare('DELETE FROM pod_holds WHERE device_hash = ?'),
      dropUser: db.prepare('DELETE FROM pod_holds WHERE user_id = ?'),
      dropNumber: db.prepare('DELETE FROM pod_holds WHERE number = ?'),
      ipHolds: db.prepare('SELECT COUNT(*) FROM pod_holds WHERE ip_hash = ? AND created_at > ?').pluck(),
      insertHold: db.prepare(
        'INSERT INTO pod_holds (number, device_hash, ip_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
      ),
      extend: db.prepare('UPDATE pod_holds SET expires_at = MAX(expires_at, ?) WHERE user_id = ?'),
      boardedHere: db.prepare(
        `SELECT 1 FROM devices d JOIN pods p ON p.user_id = d.user_id
          WHERE d.token_hash = ? AND d.trusted_at IS NOT NULL AND d.revoked_at IS NULL LIMIT 1`,
      ).pluck(),
      attach: db.prepare('UPDATE pod_holds SET user_id = ?, department = ?, show_public = ?, expires_at = ? WHERE number = ?'),
      takenInRange: db.prepare('SELECT number FROM pods WHERE number BETWEEN ? AND ? UNION ALL SELECT number FROM pod_holds WHERE number BETWEEN ? AND ?').pluck(),
      podOfUser: db.prepare('SELECT number FROM pods WHERE user_id = ?').pluck(),
      insertPod: db.prepare(
        `INSERT INTO pods (number, user_id, status, department, spot, show_public, claimed_at)
         VALUES (?, ?, 'claimed', ?, NULL, ?, ?)`,
      ),
      boardingNo: db.prepare('SELECT boarding_no FROM users WHERE id = ?').pluck(),
      nextBoardingNo: db.prepare("UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'boarding_seq' RETURNING CAST(value AS INTEGER)").pluck(),
      setBoardingNo: db.prepare('UPDATE users SET boarding_no = ? WHERE id = ?'),
      passenger: db.prepare(
        `SELECT p.department, u.boarding_no AS boardingNo, CASE WHEN p.show_public = 1 THEN u.username END AS name
           FROM pods p JOIN users u ON u.id = p.user_id WHERE p.number = ? AND p.status = 'claimed'`,
      ),
    };
  }

  private owns(h: HoldRow, who: Who): boolean {
    return (who.userId !== null && h.user_id === who.userId) || safeEqual(h.device_hash, who.deviceHash);
  }

  /** Free for this person: not lore, not booked, and not held by someone else. */
  private available(n: number, who: Who): boolean {
    if (n < 1 || n > TOTAL_PODS || n in LORE_PODS || this.q.claimed.get(n) !== undefined) return false;
    const h = this.q.hold.get(n) as HoldRow | undefined;
    return !h || this.owns(h, who);
  }

  /** The first pod someone books gives them their passenger number, for good. Runs inside the booking transaction. */
  private numberPassenger(userId: string): void {
    if (this.q.boardingNo.get(userId) != null) return;
    this.q.setBoardingNo.run(this.q.nextBoardingNo.get() as number, userId);
  }

  /** The public side of a boarding pass, with the free pod a friend could take. */
  publicPass(pod: number): PublicPass | null {
    const row = this.q.passenger.get(pod) as Pick<PublicPass, 'department' | 'boardingNo' | 'name'> | undefined;
    if (!row) return null;
    this.q.purge.run(Date.now());
    const nobody: Who = { userId: null, deviceHash: Buffer.alloc(32) };
    const nextDoor = [pod - 1, pod + 1]
      .filter((n) => n >= 1 && n <= TOTAL_PODS)
      .map((n): NextDoor => {
        if (n in LORE_PODS) return { pod: n, state: 'sealed', name: null };
        const p = this.q.passenger.get(n) as { name: string | null } | undefined;
        if (p) return { pod: n, state: 'booked', name: p.name };
        return { pod: n, state: this.available(n, nobody) ? 'free' : 'held', name: null };
      });
    return { pod, deck: deckOf(pod), ...row, nextDoor, freePod: this.nearestFree(pod) };
  }

  /**
   * The free pod closest to n, or null when the ship is full. Looks 32 pods to each side first and widens only
   * if all of those are gone, so it reads a handful of rows until the ship is nearly full.
   */
  nearestFree(n: number): number | null {
    for (let radius = 32, from = 0; ; from = radius + 1, radius *= 8) {
      const lo = Math.max(1, n - radius);
      const hi = Math.min(TOTAL_PODS, n + radius);
      const busy = new Set(this.q.takenInRange.all(lo, hi, lo, hi) as number[]);
      const free = (c: number) => c >= lo && c <= hi && !busy.has(c) && !(c in LORE_PODS);
      for (let d = from; d <= radius; d++) {
        if (free(n + d)) return n + d;
        if (free(n - d)) return n - d;
      }
      if (lo === 1 && hi === TOTAL_PODS) return null;
    }
  }

  /** A random free pod in one of these sections. Starts anywhere and goes round, so it finds the last one too. */
  private randomIn(visuals: readonly number[]): number | null {
    const start = randomInt(0, visuals.length);
    for (let i = 0; i < visuals.length; i++) {
      const [lo, hi] = podRangeOfVisual(visuals[(start + i) % visuals.length]!);
      const busy = new Set(this.q.takenInRange.all(lo, hi, lo, hi) as number[]);
      const free = [];
      for (let c = lo; c <= hi; c++) if (!busy.has(c) && !(c in LORE_PODS)) free.push(c);
      if (free.length) return free[randomInt(0, free.length)]!;
    }
    return null;
  }

  private pick(spot: NonNullable<HoldInput['spot']>, who: Who): number | null {
    switch (spot) {
      case 'beside069':
        return [POD_069 - 1, POD_069 + 1].find((n) => this.available(n, who)) ?? this.nearestFree(POD_069);
      case 'window':
        return this.randomIn(WINDOW_VISUALS);
      case 'engine':
        return this.randomIn(ENGINE_VISUALS);
      case 'surprise':
        return this.nearestFree(randomInt(1, TOTAL_PODS + 1));
    }
  }

  /** Current hold for this browser/user, if still valid. */
  currentHold(who: Who): HoldInfo | null {
    this.q.purge.run(Date.now());
    const h = ((who.userId && this.q.holdOfUser.get(who.userId)) || this.q.holdOfDevice.get(who.deviceHash)) as HoldRow | undefined;
    return h ? { number: h.number, expiresAt: h.expires_at } : null;
  }

  /** Did a passenger who still has their pod log in on this browser before? */
  boardedHere(deviceHash: Buffer): boolean {
    return this.q.boardedHere.get(deviceHash) !== undefined;
  }

  /**
   * Hold one seat for this browser. Holding another seat releases the previous one. If a sign-up is
   * waiting for its email code, the booking goes along to the new seat. Passengers with a pod can't hold any.
   */
  hold(input: HoldInput, who: Who & { ipHash: Buffer }): HoldInfo {
    const now = Date.now();
    const result = this.ctx.db.transaction(() => {
      if (who.userId && this.q.podOfUser.get(who.userId) !== undefined) throw alreadyAboard();
      this.q.purge.run(now);
      if ((this.q.ipHolds.get(who.ipHash, now - HOLD_MS) as number) >= MAX_HOLDS_PER_IP) {
        throw new AppError(429, 'rate_limited', 'Too many seats held from this network. Finish one booking first.', undefined, 120);
      }
      const n = input.number ?? this.pick(input.spot!, who);
      if (n === null) throw new AppError(409, 'ship_full', 'No free pod there right now. Try another spot.');
      if (!this.available(n, who)) throw taken(n, this.nearestFree(n));
      const before = this.q.holdOfDevice.get(who.deviceHash) as HoldRow | undefined;
      this.q.dropDevice.run(who.deviceHash);
      if (who.userId) this.q.dropUser.run(who.userId);
      this.q.dropNumber.run(n); // our own stale hold on the same seat
      this.q.insertHold.run(n, who.deviceHash, who.ipHash, now + HOLD_MS, now);
      if (who.userId) this.q.attach.run(who.userId, null, 0, now + HOLD_MS, n);
      else if (before?.user_id) this.q.attach.run(before.user_id, before.department, before.show_public, now + HOLD_MS, n);
      return { number: n, expiresAt: now + HOLD_MS };
    })();
    this.ctx.events.emit('changed');
    return result;
  }

  releaseHold(who: Who): void {
    this.q.dropDevice.run(who.deviceHash);
    if (who.userId) this.q.dropUser.run(who.userId);
    this.ctx.events.emit('changed');
  }

  /** Sign-up with a booking: the seat must be held by (or free for) this browser. */
  assertBookable(number: number, who: Who): void {
    this.q.purge.run(Date.now());
    if (!this.available(number, who)) throw taken(number, this.nearestFree(number));
  }

  /** Links this browser's hold to the new (unverified) account until the email code is confirmed. */
  attachBooking(userId: string, booking: BookingInput, ageBand: 'teen' | 'adult', who: Who & { ipHash: Buffer }): void {
    const now = Date.now();
    this.ctx.db.transaction(() => {
      this.q.purge.run(now);
      const h = this.q.hold.get(booking.number) as HoldRow | undefined;
      if (!h) {
        if (!this.available(booking.number, who)) throw taken(booking.number, this.nearestFree(booking.number));
        this.q.insertHold.run(booking.number, who.deviceHash, who.ipHash, now + BOOKING_HOLD_MS, now);
      } else if (!this.owns(h, who)) {
        throw taken(booking.number, this.nearestFree(booking.number));
      }
      this.q.attach.run(userId, booking.department, ageBand === 'adult' && booking.showPublic ? 1 : 0, now + BOOKING_HOLD_MS, booking.number);
    })();
    this.ctx.events.emit('changed');
  }

  /** A new code was sent: the seat stays held for longer than that code works. */
  extendBooking(userId: string): void {
    this.q.extend.run(Date.now() + BOOKING_HOLD_MS, userId);
  }

  /**
   * After the email code: the held seat becomes the passenger's pod. The hold outlives every
   * code, so it is only gone if they let go of it. Then they choose again (null): a boarding
   * pass never shows a pod or a job that its passenger didn't pick.
   */
  completeBooking(userId: string): number | null {
    const now = Date.now();
    const done = this.ctx.db.transaction(() => {
      if (this.q.podOfUser.get(userId) !== undefined) return null;
      const h = this.q.holdOfUser.get(userId) as HoldRow | undefined;
      if (!h || !this.available(h.number, { userId, deviceHash: h.device_hash })) return null;
      this.q.insertPod.run(h.number, userId, h.department, h.show_public, now);
      this.numberPassenger(userId);
      this.q.dropUser.run(userId);
      return h.number;
    })();
    if (done !== null) {
      audit(this.ctx.db, userId, 'pod.booked', { pod: done });
      this.ctx.events.emit('changed');
    }
    return done;
  }

  /** Signed-in passenger without a pod books one directly. One pod per account, for good. */
  claim(userId: string, ageBand: 'teen' | 'adult', input: BookingInput, who: Who): number {
    const now = Date.now();
    const n = this.ctx.db.transaction(() => {
      this.q.purge.run(now);
      if (this.q.podOfUser.get(userId) !== undefined) throw alreadyAboard();
      if (!this.available(input.number, who)) throw taken(input.number, this.nearestFree(input.number));
      this.q.insertPod.run(input.number, userId, input.department, ageBand === 'adult' && input.showPublic ? 1 : 0, now);
      this.numberPassenger(userId);
      this.q.dropNumber.run(input.number);
      this.q.dropDevice.run(who.deviceHash);
      this.q.dropUser.run(userId);
      return input.number;
    })();
    audit(this.ctx.db, userId, 'pod.booked', { pod: n, department: input.department });
    this.ctx.events.emit('changed');
    return n;
  }

  setVisibility(userId: string, ageBand: 'teen' | 'adult', showPublic: boolean): void {
    this.ctx.db.prepare('UPDATE pods SET show_public = ? WHERE user_id = ?').run(ageBand === 'adult' && showPublic ? 1 : 0, userId);
    this.ctx.events.emit('changed');
  }
}
