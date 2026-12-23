import { api } from './api';

let sent = 0;

/**
 * Tells the server log that something broke in a visitor's browser: what, and on which
 * page. Nothing about the person. At most three per visit.
 */
export function report(kind: 'crash' | 'webgl' | 'load', error: unknown): void {
  if (import.meta.env.DEV || sent >= 3) return;
  sent += 1;
  const message = (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 300);
  api.post('/report', { kind, message, page: location.pathname.slice(0, 120) }).catch(() => undefined);
}

export function watchForCrashes(): void {
  window.addEventListener('error', (e) => {
    // Errors inside browser extensions or in-app browsers' own scripts are not ours.
    if (e.filename?.startsWith(location.origin)) report('crash', e.error ?? e.message);
  });
  window.addEventListener('unhandledrejection', (e) => {
    if (e.reason instanceof Error && e.reason.stack?.includes(location.origin)) report('crash', e.reason);
  });
}
