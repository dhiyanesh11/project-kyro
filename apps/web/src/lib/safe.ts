/** Storage throws in some private-browsing modes and in-app browsers. */
export const stored = {
  /** False when this browser refuses to store anything. */
  works(): boolean {
    try {
      localStorage.setItem('ark.test', '1');
      localStorage.removeItem('ark.test');
      return true;
    } catch {
      return false;
    }
  },
  drop(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      /* preference only */
    }
  },
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* preference only */
    }
  },
};

/** After a new deploy, old tabs ask for chunks that no longer exist: reload once. */
export function recoverFromStaleChunks(): void {
  window.addEventListener('vite:preloadError', (event) => {
    try {
      const last = Number(sessionStorage.getItem('ark.reloaded') ?? 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem('ark.reloaded', String(Date.now()));
    } catch {
      return;
    }
    event.preventDefault();
    location.reload();
  });
}
