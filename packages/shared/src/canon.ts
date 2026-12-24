/** Story canon from Ark 100K Parts 1–2. Single source of truth for API and web. */

export const TOTAL_PODS = 100_000;
export const POD_069 = 69;

/** Pods that can never be claimed: 069 is sealed, the rest are story reserves. */
export const LORE_PODS: Readonly<Record<number, 'sealed' | 'reserved'>> = {
  69: 'sealed',
  67: 'reserved',
  777: 'reserved',
  999: 'reserved',
  100_000: 'reserved',
};

export const SPOTS = ['window', 'engine', 'beside069', 'surprise'] as const;
export type Spot = (typeof SPOTS)[number];

export interface Department {
  slug: string;
  name: string;
  /** Slots shown in the videos. Displayed only; not enforced (see README). */
  storySlots: number | null;
  blurb: string;
}

export const DEPARTMENTS: readonly Department[] = [
  { slug: 'cockpit', name: 'Flight crew', storySlots: null, blurb: 'Fly the ARK. Nine consoles, one captain’s chair.' },
  { slug: 'medbay', name: 'Med bay', storySlots: 40, blurb: 'Keep every sleeper alive. Vitals never sleep.' },
  { slug: 'garden', name: 'Garden', storySlots: 50, blurb: 'Grow every meal under violet grow lights.' },
  { slug: 'engineering', name: 'Engineering', storySlots: 60, blurb: 'Feed the cyan reactor core. Mind the steam.' },
  { slug: 'library', name: 'Library', storySlots: null, blurb: 'Guard the knowledge of Earth. And one librarian.' },
  { slug: 'observation', name: 'Observation deck', storySlots: null, blurb: 'Glass dome, star charts, the best seat in space.' },
  { slug: 'kitchen', name: 'Kitchen and pantry', storySlots: 30, blurb: 'Feed the crew from a pantry built for decades.' },
  { slug: 'academy', name: 'Survival academy', storySlots: 40, blurb: 'Learn to survive Kepler-452b before we land.' },
] as const;

export const DEPARTMENT_SLUGS = DEPARTMENTS.map((d) => d.slug) as [string, ...string[]];

export interface Milestone {
  threshold: number;
  title: string;
  detail: string;
  /** The day (episode) this happened in the videos. From then on it is true here as well, whatever the count says. */
  storyDay?: number;
}

export const MILESTONES: readonly Milestone[] = [
  { threshold: 1_000, title: 'Engines on', detail: 'Five bell nozzles light up on the pad.', storyDay: 2 },
  { threshold: 5_000, title: 'Observation Deck opens', detail: 'Kitchen + Pantry and Survival Academy added.', storyDay: 2 },
  { threshold: 10_000, title: 'Lift-off', detail: 'The ARK leaves the pad.' },
  { threshold: 100_000, title: 'Kepler-452b', detail: 'Every pod full. We reach the planet.' },
] as const;

export const milestoneReached = (m: Milestone, onBoard: number, day: number): boolean => onBoard >= m.threshold || (m.storyDay !== undefined && day >= m.storyDay);

/** The first passengers get "Founding crew" on their boarding pass. */
export const FOUNDING_CREW = 1_000;

export const CANON_DEFAULTS = { day: 2 } as const;

/** How long a tapped seat is held for one browser while its owner books it. */
export const HOLD_MINUTES = 10;

/**
 * Youngest age that can make an account. India's DPDP Rules ask for verified parental
 * consent for everyone under 18 from May 2027: raising this to 18 is the simple way to comply.
 */
export const MIN_ACCOUNT_AGE = 13;
