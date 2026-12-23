import { COMPARTMENTS } from '../compartments';

export interface PageInfo {
  path: string;
  /** Shown in the tab, in search results and when the link is shared. */
  title: string;
  description: string;
  /** Kept out of search engines: personal or single-use pages. */
  private?: true;
  /** Picture for link previews; the launch pad when left out. */
  image?: string;
  /** Answers for every address below this one, such as /p/500. */
  below?: true;
}

const NAME = 'ARK-100K';

/** Every address on the site. The build writes one HTML file for each, so shared links show the right title and picture. */
export const PAGES: readonly PageInfo[] = [
  { path: '/', title: `${NAME}: book a bed on the ship to Kepler-452b`, description: 'Walk through a colony ship from the @storiesbykyro stories, pick your sleep pod and join the crew. Free.' },
  { path: '/ship', title: `Visit the ship | ${NAME}`, description: 'Circle the ARK-100K on its launch pad, look through the hull and step inside nine rooms.' },
  { path: '/book', title: `Book your pod | ${NAME}`, description: 'Choose a sleep pod on the hull. We hold it for ten minutes while you make your account.' },
  { path: '/specs', title: `The ship | ${NAME}`, description: 'What the ARK-100K is made of, from the glass nose to five engines.' },
  { path: '/crew', title: `The crew | ${NAME}`, description: 'Eight jobs on board, and the passengers who booked most recently.' },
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
