import { useEffect, useState } from 'react';
import type { PublicPass } from '@ark/shared';
import { api, HttpError } from '../lib/api';

/** A pass as others see it, with who sleeps on either side. Looked up again when the tab comes back. */
export function usePublicPass(pod: number | undefined): { pass: PublicPass | null; missing: boolean; failed: boolean } {
  const [state, setState] = useState<{ pass: PublicPass | null; missing: boolean; failed: boolean }>({ pass: null, missing: false, failed: false });
  useEffect(() => {
    if (!pod) return;
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      api.get<PublicPass>(`/ship/pass/${pod}`).then(
        (pass) => alive && setState({ pass, missing: false, failed: false }),
        (err: unknown) => {
          if (!alive) return;
          const missing = err instanceof HttpError && (err.status === 404 || err.status === 400);
          setState((s) => ({ pass: missing ? null : s.pass, missing, failed: !missing }));
        },
      );
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [pod]);
  return state;
}
