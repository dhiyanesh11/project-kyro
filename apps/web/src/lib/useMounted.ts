import { useSyncExternalStore } from 'react';

const never = () => () => undefined;

/** False in the ready-made HTML and while React takes that over, true from then on. For parts only a browser can draw. */
export const useMounted = (): boolean => useSyncExternalStore(never, () => true, () => false);
