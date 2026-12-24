export interface Episode {
  slug: string;
  /** The day on the ship's clock: one per episode. */
  day: number;
  title: string;
  summary: string;
  /** Picture in public/img. */
  picture: string;
  /** The video's id on YouTube, once it is there. */
  youtube?: string;
}

/** One per video. For a new one: add it here, and its text in story.ts. */
export const EPISODES: readonly Episode[] = [
  {
    slug: 'part-1',
    day: 1,
    title: 'A hundred thousand empty beds',
    summary: 'A colony ship is standing on the pad with nobody in it. It needs a hundred thousand people. One of its beds is already taken.',
    picture: 'pod_shaft',
    youtube: 'nB7dwuNnnjk',
  },
  {
    slug: 'part-2',
    day: 2,
    title: 'Plus one',
    summary: 'More than five thousand people are aboard, the engines are running, and the ship counts one heartbeat too many.',
    picture: 'crew_corridor',
  },
];
