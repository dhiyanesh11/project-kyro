import { useEffect, useRef } from 'react';
import { CONTACT_EMAIL, INSTAGRAM } from '../lib/site';
import s from './AdSlot.module.css';

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

const CLIENT = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined;
let scriptRequested = false;

function loadAdSense(client: string): void {
  if (scriptRequested) return;
  scriptRequested = true;
  // Non-personalised ads only: the audience includes minors (see README, "Ads").
  window.adsbygoogle = window.adsbygoogle ?? [];
  window.adsbygoogle.requestNonPersonalizedAds = 1;
  const el = document.createElement('script');
  el.async = true;
  el.crossOrigin = 'anonymous';
  el.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(el);
}

/**
 * A reserved, labelled ad box. Fixed min-height prevents layout shift (CLS);
 * it lazy-loads when near the viewport and never sits next to interactive 3D.
 * Without VITE_ADSENSE_CLIENT it renders a quiet placeholder for sponsors.
 */
export function AdSlot({ slot, place }: { slot: string | undefined; place: 'top' | 'bottom' }) {
  const ref = useRef<HTMLDivElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (!CLIENT || !slot || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || pushed.current) return;
        pushed.current = true;
        loadAdSense(CLIENT);
        (window.adsbygoogle = window.adsbygoogle ?? []).push({});
        io.disconnect();
      },
      { rootMargin: '300px' },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [slot]);

  return (
    <aside className={s.wrap} aria-label={`Advertisement, ${place} of page`}>
      <span className={s.label}>Advertisement</span>
      <div ref={ref} className={`${s.box} ${CLIENT && slot ? '' : s.empty}`}>
        {CLIENT && slot ? (
          <ins
            className="adsbygoogle"
            style={{ display: 'block' }}
            data-ad-client={CLIENT}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        ) : (
          <div className={s.placeholder}>
            <strong>Your ad could go here</strong>
            {CONTACT_EMAIL ? (
              <a href={`mailto:${CONTACT_EMAIL}?subject=Advertising on ARK-100K`}>{CONTACT_EMAIL}</a>
            ) : (
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
                Message @storiesbykyro on Instagram
              </a>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
