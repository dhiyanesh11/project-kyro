import { useEffect, useState } from 'react';
import type { Quality } from '../three/assets';
import { stored } from './safe';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** This device couldn't keep up once: later pages start light, until the site is opened again. */
let slow = false;

export function useQuality() {
  const [quality, setQuality] = useState<Quality>(() => {
    const saved = stored.get('ark.quality');
    if (saved === 'high' || saved === 'low') return saved;
    return slow || navigator.hardwareConcurrency <= 4 ? 'low' : 'high';
  });
  return {
    quality,
    toggle: () => {
      const q = quality === 'high' ? 'low' : 'high';
      stored.set('ark.quality', q);
      setQuality(q);
    },
    /** Called when the frame rate drops; a manual choice always wins. */
    drop: () => {
      slow = true;
      if (!stored.get('ark.quality')) setQuality('low');
    },
  };
}
