// By path, not by package name: vite.config.ts reads this list too, before packages are set up.
import { DEPARTMENTS } from '../../../../packages/shared/src/canon';
import { COMPARTMENTS } from '../compartments';
import { JOB_ROOM } from '../content/jobRooms';
import { EPISODES } from '../content/episodes';
import { TOPICS } from '../content/science';

export interface PageInfo {
  path: string;
  /** Shown in the tab, in search results and when the link is shared. */
  title: string;
  description: string;
  /** Kept out of search engines: personal or single-use pages. */
  private?: true;
  /** A tool with hardly any words in it, so it stays out of search results. Its written page is listed instead. */
  tool?: true;
  /** Something to read: gets a byline, and is described to search engines as an article. */
  article?: true;
  /** Last real change to the words, as YYYY-MM-DD. Change it together with the text. */
  updated?: string;
  /** Picture for link previews; the launch pad when left out. */
  image?: string;
  /** Answers for every address below this one, such as /p/500. */
  below?: true;
}

const NAME = 'ARK-100K';
/** The day the site opened. Pages without a date of their own have not changed since. */
export const OPENED = '2026-12-24';
const room = (slug: string) => `/img/og/${slug}.jpg`;

/** Every address on the site. The build writes one HTML file for each, so shared links show the right title and picture. */
export const PAGES: readonly PageInfo[] = [
  { path: '/', title: `${NAME} (Ark100K): book a bed on the ship to Kepler-452b`, description: 'Ark100K is a colony spaceship you can explore in 3D in your browser. Book one of 100,000 sleep pods, get a boarding pass and join the @storiesbykyro story. Free.' },
  { path: '/ship', title: `Visit the ship | ${NAME}`, description: 'Circle the ARK-100K on its launch pad, look through the hull and step inside nine rooms.', tool: true },
  { path: '/book', title: `Book your pod | ${NAME}`, description: 'Choose a sleep pod on the hull. We hold it for ten minutes while you make your account.', tool: true },
  { path: '/specs', title: `Inside the ${NAME}: layout, rooms and engines`, description: 'The ARK-100K from the glass nose to five engines: what each part does, how it is laid out inside and where you can go.' },
  { path: '/crew', title: `Crew jobs on a colony ship | ${NAME}`, description: 'Eight jobs on board, how to choose one, and the passengers who booked most recently.' },
  { path: '/story', title: `The story so far | ${NAME}`, description: 'Every episode of the ARK-100K story, written out: the empty ship, its first passengers and the door that was welded shut.' },
  ...EPISODES.map((e) => ({ path: `/story/${e.slug}`, title: `Part ${e.day}: ${e.title} | ${NAME}`, description: e.summary, article: true as const, image: room(e.picture) })),
  ...DEPARTMENTS.map((d) => ({ path: `/crew/${d.slug}`, title: `${d.name}: a job on a colony ship | ${NAME}`, description: `${d.blurb} What the job is like, who it suits and where you would work.`, article: true as const, image: room(JOB_ROOM[d.slug] ?? 'bridge') })),
  { path: '/science', title: `The real science behind the ship | ${NAME}`, description: 'Sleeping for years, growing food in orbit, making weight, reaching another star: what is real, what isn’t, and where each fact comes from.' },
  ...TOPICS.map((t) => ({ path: `/science/${t.slug}`, title: `${t.search} | ${NAME}`, description: `${t.summary} With sources.`, article: true as const, image: room(t.room) })),
  { path: '/pod-069', title: `Pod 069: what we know | ${NAME}`, description: 'One bed on the ship was welded shut from the outside, and something in it has a heartbeat. Everything known so far.', article: true, image: room('pod069') },
  { path: '/kepler-452b', title: `Kepler-452b: distance, size, and is it real? | ${NAME}`, description: 'How Kepler-452b was found, what it might be like, how far away it is, and why some astronomers aren’t sure it exists.', article: true, image: room('observation') },
  { path: '/making', title: `How we built a 3D spaceship for the browser | ${NAME}`, description: 'A 3D spaceship made of Python scripts in Blender and three.js, with light calculated in advance so it runs on a phone.', article: true, image: room('engine') },
  { path: '/about', title: `About ${NAME} (Ark100K): what it is and who makes it`, description: 'Ark100K is the home of an animated story by @storiesbykyro. What this site is, what it isn’t, who makes it and how it treats its passengers.' },
  { path: '/contact', title: `Contact | ${NAME}`, description: 'How to reach the people behind ARK-100K about your account, your data or anything that is broken.' },
  { path: '/privacy', title: `Privacy | ${NAME}`, description: 'What ARK-100K stores about you, why, for how long, and how to delete it.' },
  { path: '/terms', title: `Terms | ${NAME}`, description: 'The rules of the ship: one free pod for each person, what your name can be, what you may share and what we can’t promise.' },
  { path: '/join', title: `Sign up | ${NAME}`, description: 'Make an account and get your sleep pod.', private: true },
  { path: '/login', title: `Log in | ${NAME}`, description: 'Log in to see your pod.', private: true },
  { path: '/verify', title: `Enter your code | ${NAME}`, description: 'Enter the code we emailed you.', private: true },
  { path: '/forgot', title: `Reset your password | ${NAME}`, description: 'Get a code to set a new password.', private: true },
  { path: '/p', title: `A boarding pass for the ${NAME}`, description: 'Someone you know has a sleep pod on this ship. The one next door could be yours.', private: true, below: true, image: '/img/og/pass.jpg' },
  { path: '/me', title: `Your pod | ${NAME}`, description: 'Your pod, your devices and your data.', private: true },
  ...COMPARTMENTS.map((c) => ({
    path: `/ship/rooms/${c.slug}`,
    title: `${c.title}: walk through it in 3D | ${NAME}`,
    description: `${c.about} Walk around it in your browser.`,
    article: true as const,
    image: room(c.slug),
  })),
];

export const NOT_FOUND: PageInfo = { path: '/404', title: `Page not found | ${NAME}`, description: 'This deck doesn’t exist.', private: true };

export const pageInfo = (pathname: string): PageInfo => {
  const path = pathname.replace(/\/+$/, '') || '/';
  return PAGES.find((p) => p.path === path || (p.below && path.startsWith(`${p.path}/`))) ?? NOT_FOUND;
};

/** The way back up, for the line above a title and for search results: Home, The crew, Med bay. */
const PARENTS: Readonly<Record<string, string>> = { '/crew': 'The crew', '/story': 'The story', '/science': 'The real science', '/specs': 'The ship' };
export function parentOf(path: string): { to: string; name: string } | undefined {
  const to = path.startsWith('/ship/rooms/') ? '/specs' : path.slice(0, path.lastIndexOf('/'));
  return PARENTS[to] ? { to, name: PARENTS[to] } : undefined;
}

/** 24 December 2026 */
export const longDate = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
