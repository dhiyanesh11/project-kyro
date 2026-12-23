/** API response contracts shared by server and client. */

export interface ApiError {
  error: string;
  message: string;
  fields?: Record<string, string>;
}

export type AuthNext =
  | { next: 'session'; user: MeUser }
  | { next: 'otp'; challengeId: string; purpose: OtpPurpose; emailHint: string; /** Local test mode only (no mail server configured): the code itself. */ devCode?: string };

export type OtpPurpose = 'verify_email' | 'new_device' | 'reset';

export interface MyPod {
  number: number;
  /** 1 is in the nose. */
  deck: number;
  department: string;
  spot: string | null;
  showPublic: boolean;
  claimedAt: number;
}

export interface MeUser {
  id: string;
  username: string;
  emailHint: string;
  role: 'crew' | 'mod' | 'admin';
  ageBand: 'teen' | 'adult';
  createdAt: number;
  /** Passenger number: 1 for the first person who boarded. */
  boardingNo: number | null;
  pod: MyPod | null;
}

export interface NextDoor {
  pod: number;
  state: 'free' | 'booked' | 'held' | 'sealed';
  /** Only for passengers who chose to show their name. */
  name: string | null;
}

/** What anyone with the link may see of a boarding pass. */
export interface PublicPass {
  pod: number;
  deck: number;
  name: string | null;
  department: string;
  boardingNo: number | null;
  /** The pods on either side. */
  nextDoor: NextDoor[];
  /** Closest pod a friend could take: next door if possible. */
  freePod: number | null;
}

export interface DeviceInfo {
  id: string;
  label: string;
  current: boolean;
  trustedAt: number | null;
  lastSeenAt: number;
}

export interface ShipStatus {
  day: number;
  /** Passengers = verified crew who booked a pod (one per email). */
  onBoard: number;
  /** Passengers who chose to show their username on their pod. */
  named: number;
  total: number;
  departments: Record<string, number>;
  milestones: { threshold: number; title: string; unlocked: boolean }[];
  recent: { pod: number; name: string | null }[];
  /** Changes whenever any pod is booked, moved or freed; refetch /ship/pods when it does. */
  podsVersion: number;
  updatedAt: number;
}

export interface HoldInfo {
  number: number;
  expiresAt: number;
}

/** Compact pod map for the 3D view: [podNumber, publicNameOrEmpty, departmentIndex]. */
export interface ShipPods {
  claimed: [number, string, number][];
  generatedAt: number;
}

export type SeatStatus = 'claimed' | 'sealed' | 'reserved' | 'held';

export interface VisualPodDetail {
  visual: number;
  range: [number, number];
  /** Only seats that are not free. Seats missing from this list are available. */
  pods: { pod: number; name: string | null; department: string; status: SeatStatus }[];
  /** This browser's current hold, if it falls in this block. */
  yourHold: HoldInfo | null;
}
