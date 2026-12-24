import {
  CANON_DEFAULTS,
  DEPARTMENTS,
  type HoldInfo,
  LORE_PODS,
  MILESTONES,
  milestoneReached,
  type SeatStatus,
  TOTAL_PODS,
  type ShipPods,
  type ShipStatus,
  type VisualPodDetail,
  podRangeOfVisual,
} from '@ark/shared';
import type { AppContext } from '../../context.js';
import { getSetting, setSetting } from '../../db/settings.js';

const STATUS_TTL_MS = 2_000;
const PODS_TTL_MS = 3_000;
const DEPT_INDEX = new Map(DEPARTMENTS.map((d, i) => [d.slug, i]));

/**
 * Public read models for the ship. Passengers = booked pods, and every
 * verified account has exactly one, so passengers = registered crew.
 */
export class ShipService {
  private status?: { at: number; value: ShipStatus };
  private pods?: { at: number; value: ShipPods; json: string };
  private version = Date.now();

  constructor(private readonly ctx: AppContext) {
    ctx.events.on('changed', () => this.invalidate());
  }

  invalidate(): void {
    this.status = undefined;
    // The seat list is only rebuilt every few seconds, however fast bookings come in.
    this.version += 1;
  }

  getStatus(): ShipStatus {
    const now = Date.now();
    if (this.status && now - this.status.at < STATUS_TTL_MS) return this.status.value;
    const db = this.ctx.db;
    const counts = db
      .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(show_public), 0) AS named FROM pods WHERE status = 'claimed'")
      .get() as { n: number; named: number };
    const departments = Object.fromEntries(DEPARTMENTS.map((d) => [d.slug, 0]));
    for (const r of db
      .prepare("SELECT department, COUNT(*) AS n FROM pods WHERE status = 'claimed' GROUP BY department")
      .all() as { department: string; n: number }[]) {
      departments[r.department] = r.n;
    }
    const recent = db
      .prepare(
        `SELECT p.number AS pod, CASE WHEN p.show_public = 1 THEN u.username END AS name
           FROM pods p JOIN users u ON u.id = p.user_id
          WHERE p.status = 'claimed' ORDER BY p.claimed_at DESC LIMIT 8`,
      )
      .all() as { pod: number; name: string | null }[];
    const day = Number(getSetting(db, 'day') ?? CANON_DEFAULTS.day);
    const value: ShipStatus = {
      day,
      onBoard: counts.n,
      named: counts.named,
      total: TOTAL_PODS,
      departments,
      milestones: MILESTONES.map((m) => ({ threshold: m.threshold, title: m.title, unlocked: milestoneReached(m, counts.n, day) })),
      recent,
      podsVersion: this.version,
      updatedAt: now,
    };
    this.status = { at: now, value };
    return value;
  }

  /** Compact list for the 3D view. Private crew appear as booked pods with no name. */
  getPods(): ShipPods {
    const now = Date.now();
    if (this.pods && now - this.pods.at < PODS_TTL_MS) return this.pods.value;
    const rows = this.ctx.db
      .prepare(
        `SELECT p.number, CASE WHEN p.show_public = 1 THEN u.username ELSE '' END AS name, p.department
           FROM pods p JOIN users u ON u.id = p.user_id WHERE p.status = 'claimed' ORDER BY p.number`,
      )
      .all() as { number: number; name: string; department: string }[];
    const value: ShipPods = {
      claimed: rows.map((r) => [r.number, r.name, DEPT_INDEX.get(r.department) ?? -1]),
      generatedAt: now,
    };
    this.pods = { at: now, value, json: JSON.stringify(value) };
    return value;
  }

  /** The same list, already serialised: thousands of visitors get one string. */
  getPodsJson(): string {
    this.getPods();
    return this.pods!.json;
  }

  /** One seat-map section (the real pods behind one drawn pod), with every non-free seat. */
  visualDetail(visual: number, yourHold: HoldInfo | null): VisualPodDetail {
    const range = podRangeOfVisual(visual);
    const now = Date.now();
    const rows = this.ctx.db
      .prepare(
        `SELECT p.number AS pod, p.status, p.department, CASE WHEN p.show_public = 1 THEN u.username END AS name
           FROM pods p LEFT JOIN users u ON u.id = p.user_id
          WHERE p.number BETWEEN ? AND ?
         UNION ALL
         SELECT h.number, 'held', NULL, NULL FROM pod_holds h
          WHERE h.number BETWEEN ? AND ? AND h.expires_at >= ?
         ORDER BY 1`,
      )
      .all(range[0], range[1], range[0], range[1], now) as {
      pod: number;
      status: SeatStatus;
      department: string | null;
      name: string | null;
    }[];
    const pods = rows
      .filter((r) => !(r.status === 'held' && yourHold?.number === r.pod))
      .map((r) => ({ pod: r.pod, status: r.status, name: r.name, department: r.department ?? '' }));
    for (const [n, status] of Object.entries(LORE_PODS)) {
      const num = Number(n);
      if (num >= range[0] && num <= range[1] && !pods.some((p) => p.pod === num)) {
        pods.push({ pod: num, status, name: null, department: '' });
      }
    }
    pods.sort((a, b) => a.pod - b.pod);
    const hold = yourHold && yourHold.number >= range[0] && yourHold.number <= range[1] ? yourHold : null;
    return { visual, range, pods, yourHold: hold };
  }

  setDay(day: number): void {
    setSetting(this.ctx.db, 'day', String(day));
    this.ctx.events.emit('changed');
  }
}
