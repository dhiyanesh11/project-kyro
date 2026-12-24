import { type ComponentType, createElement, lazy } from 'react';
import { matchPath } from 'react-router-dom';

interface Route {
  path: string;
  Page: ComponentType;
  preload: () => Promise<void>;
}

/**
 * A page in its own file. After `preload` it renders at once, without the "Loading" step:
 * the build needs that to write the page as HTML, and the browser to take that HTML over unchanged.
 */
function page(path: string, load: () => Promise<{ default: ComponentType }>): Route {
  let ready: ComponentType | undefined;
  const Later = lazy(load);
  return {
    path,
    Page: () => createElement(ready ?? Later),
    preload: async () => {
      ready = (await load()).default;
    },
  };
}
const topic = (path: string, name: 'Pod069' | 'Kepler' | 'Making' | 'About' | 'Contact') => page(path, () => import('./pages/read/Topics').then((m) => ({ default: m[name] })));

/** Full screen, no header or footer. */
export const STAGES: readonly Route[] = [
  page('/ship/rooms/:slug', () => import('./pages/room/Room')),
  page('/book', () => import('./pages/book/Book')),
];
export const SHIP = page('/ship', () => import('./pages/ship/Ship'));

/** Everything except the landing page is split into its own file. */
export const PAGES_WITH_MENU: readonly Route[] = [
  page('/specs', () => import('./pages/Specs')),
  page('/crew', () => import('./pages/Crew')),
  page('/crew/:slug', () => import('./pages/read/Job')),
  page('/story', () => import('./pages/read/Story').then((m) => ({ default: m.StoryIndex }))),
  page('/story/:slug', () => import('./pages/read/Story')),
  page('/science', () => import('./pages/read/Science').then((m) => ({ default: m.ScienceIndex }))),
  page('/science/:slug', () => import('./pages/read/Science')),
  topic('/pod-069', 'Pod069'),
  topic('/kepler-452b', 'Kepler'),
  topic('/making', 'Making'),
  topic('/about', 'About'),
  topic('/contact', 'Contact'),
  page('/join', () => import('./pages/auth/Join')),
  page('/login', () => import('./pages/auth/Login')),
  page('/verify', () => import('./pages/auth/Verify')),
  page('/forgot', () => import('./pages/auth/Forgot')),
  page('/me', () => import('./pages/Me')),
  page('/p/:pod', () => import('./pages/Pass')),
];

/** Fetches the file for this address before the first render. */
export async function preloadPage(pathname: string): Promise<void> {
  await [...STAGES, SHIP, ...PAGES_WITH_MENU].find((r) => matchPath(r.path, pathname))?.preload();
}
