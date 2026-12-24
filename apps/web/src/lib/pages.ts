// By path, not by package name: vite.config.ts reads this list too, before packages are set up.
import { DEPARTMENTS } from '../../../../packages/shared/src/canon';
import { COMPARTMENTS } from '../compartments';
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
  /** Picture for link previews; the launch pad when left out. */
  image?: string;
  /** Answers for every address below this one, such as /p/500. */
  below?: true;
}

const NAME = 'ARK-100K';

/** Every address on the site. The build writes one HTML file for each, so shared links show the right title and picture. */
export const PAGES: readonly PageInfo[] = [
  { path: '/', title: `${NAME}: book a bed on the ship to Kepler-452b`, description: 'Walk through a colony ship from the @storiesbykyro stories, pick your sleep pod and join the crew. Free.' },
  { path: '/ship', title: `Visit the ship | ${NAME}`, description: 'Circle the ARK-100K on its launch pad, look through the hull and step inside nine rooms.', tool: true },
  { path: '/book', title: `Book your pod | ${NAME}`, description: 'Choose a sleep pod on the hull. We hold it for ten minutes while you make your account.', tool: true },
  { path: '/specs', title: `The ship | ${NAME}`, description: 'The ARK-100K from the glass nose to five engines: what each part does, how it is laid out inside and where you can go.' },
  { path: '/crew', title: `The crew | ${NAME}`, description: 'Eight jobs on board, how to choose one, and the passengers who booked most recently.' },
  { path: '/story', title: `The story so far | ${NAME}`, description: 'Every episode of the ARK-100K story, written out: the empty ship, its first passengers and the door that was welded shut.' },
  ...EPISODES.map((e) => ({ path: `/story/${e.slug}`, title: `Part ${e.day}: ${e.title} | ${NAME}`, description: e.summary })),
  ...DEPARTMENTS.map((d) => ({ path: `/crew/${d.slug}`, title: `${d.name}, a job on board | ${NAME}`, description: `${d.blurb} What the job is like, who it suits and where you would work.` })),
  { path: '/science', title: `The real science behind the ship | ${NAME}`, description: 'Sleeping for years, growing food in orbit, making weight, reaching another star: what is real, what isn’t, and where each fact comes from.' },
  ...TOPICS.map((t) => ({ path: `/science/${t.slug}`, title: `${t.title} | ${NAME}`, description: t.summary })),
  { path: '/pod-069', title: `Pod 069: what we know | ${NAME}`, description: 'One bed on the ship was welded shut from the outside, and something in it has a heartbeat. Everything known so far.' },
  { path: '/kepler-452b', title: `Kepler-452b, the real planet | ${NAME}`, description: 'How it was found, what it might be like, how far away it is, and why some astronomers aren’t sure it exists.' },
  { path: '/making', title: `How the ship was built | ${NAME}`, description: 'A 3D spaceship made of Python scripts, with light calculated in advance so it runs on a phone.' },
  { path: '/about', title: `About | ${NAME}`, description: 'What this site is, who makes it and how it treats its passengers.' },
  { path: '/contact', title: `Contact | ${NAME}`, description: 'How to reach the people behind ARK-100K about your account, your data or anything that is broken.' },
  { path: '/privacy', title: `Privacy | ${NAME}`, description: 'What ARK-100K stores about you, why, for how long, and how to delete it.' },
  { path: '/terms', title: `Terms | ${NAME}`, description: 'The rules of the ship.' },
  { path: '/join', title: `Sign up | ${NAME}`, description: 'Make an account and get your sleep pod.', private: true },
  { path: '/login', title: `Log in | ${NAME}`, description: 'Log in to see your pod.', private: true },
  { path: '/verify', title: `Enter your code | ${NAME}`, description: 'Enter the code we emailed you.', private: true },
  { path: '/forgot', title: `Reset your password | ${NAME}`, description: 'Get a code to set a new password.', private: true },
  { path: '/p', title: `A boarding pass for the ${NAME}`, description: 'Someone you know has a sleep pod on this ship. The one next door could be yours.', private: true, below: true, image: '/img/og/pass.jpg' },
  { path: '/me', title: `Your pod | ${NAME}`, description: 'Your pod, your devices and your data.', private: true },
  ...COMPARTMENTS.map((c) => ({
    path: `/ship/rooms/${c.slug}`,
    title: `${c.title} | ${NAME}`,
    description: `${c.subtitle}. Walk around it in your browser.`,
    image: `/img/og/${c.slug}.jpg`,
  })),
];

export const NOT_FOUND: PageInfo = { path: '/404', title: `Page not found | ${NAME}`, description: 'This deck doesn’t exist.', private: true };

export const pageInfo = (pathname: string): PageInfo => {
  const path = pathname.replace(/\/+$/, '') || '/';
  return PAGES.find((p) => p.path === path || (p.below && path.startsWith(`${p.path}/`))) ?? NOT_FOUND;
};
