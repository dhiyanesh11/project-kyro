import { useEffect, useMemo, useRef, useState } from 'react';
import { DEPARTMENTS, POD_069, type ShipPods, VISUAL_PODS, visualIndexOf } from '@ark/shared';
import { api } from '../../lib/api';

export interface PodData {
  /** podNumber → [publicName or '', department index] */
  claimed: Map<number, [string, number]>;
  /** per drawn pod: how many real pods behind it are booked / show a name */
  bookedVisual: Uint16Array;
  namedVisual: Uint16Array;
  visual069: number;
  ready: boolean;
}

/** On a busy day bookings arrive every second: redraw the hull now and then, not every time. */
const REFRESH_MS = 20_000;

/** Public pod map. Refetches after bookings, at most once per REFRESH_MS. */
export function usePodData(version: number | undefined): PodData {
  const [pods, setPods] = useState<ShipPods | null>(null);
  const last = useRef(0);
  const here = useRef(true);

  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  useEffect(() => {
    const due = last.current ? last.current + REFRESH_MS * (1 + Math.random() * 0.5) - Date.now() : 0;
    const timer = setTimeout(() => {
      last.current = Date.now();
      api.get<ShipPods>('/ship/pods').then(
        // A list that is on its way still counts when the version moves on meanwhile. Only leaving the page drops it.
        (p) => here.current && setPods(p),
        () => undefined,
      );
    }, Math.max(0, due));
    return () => clearTimeout(timer);
  }, [version]);

  return useMemo(() => {
    const claimed = new Map<number, [string, number]>();
    const bookedVisual = new Uint16Array(VISUAL_PODS);
    const namedVisual = new Uint16Array(VISUAL_PODS);
    for (const [n, name, dept] of pods?.claimed ?? []) {
      claimed.set(n, [name, dept]);
      const v = visualIndexOf(n);
      bookedVisual[v]! += 1;
      if (name) namedVisual[v]! += 1;
    }
    return { claimed, bookedVisual, namedVisual, visual069: visualIndexOf(POD_069), ready: pods !== null };
  }, [pods]);
}

export const departmentName = (i: number) => DEPARTMENTS[i]?.name ?? 'Crew';
