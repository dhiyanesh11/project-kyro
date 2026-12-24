import { useEffect, useRef, useState } from 'react';
import { AD_CLIENT, AD_SLOTS } from '../lib/site';
import s from './AdSlot.module.css';

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

/** Empty boxes in the places where ads will go. Only on your own computer: a build for the live site leaves this out. */
const PREVIEW = import.meta.env.DEV && !!import.meta.env.VITE_ADS_PREVIEW;

/** first: bottom of the home page's first screen. home: between two parts of the home page. read: on written pages. */
export type AdPlace = 'first' | 'home' | 'read';
const UNIT: Record<AdPlace, string> = { first: AD_SLOTS.homeTop, home: AD_SLOTS.homeBottom, read: AD_SLOTS.read };

export const hasAd = (place: AdPlace) => PREVIEW || (!!AD_CLIENT && !!UNIT[place]);

/**
 * Exact sizes, so an ad can never push the text around or fill a phone's screen.
 * Google wants these rules next to the ad code and not in a stylesheet file.
 * On screens too narrow for the smallest size the ad is hidden, and then none is asked for.
 */
const SIZES = {
  wide: `.ark_ad_wide{display:none}
@media (min-width:352px){.ark_ad_wide{display:inline-block;width:320px;height:100px}}
@media (min-width:800px){.ark_ad_wide{width:728px;height:90px}}`,
  read: `.ark_ad_read{display:none}
@media (min-width:332px){.ark_ad_read{display:inline-block;width:300px;height:250px}}
@media (min-width:560px){.ark_ad_read{width:468px;height:60px}}
@media (min-width:1280px){.ark_ad_read{width:728px;height:90px}}`,
};

let script: Promise<void> | undefined;

/** Waits for the page itself: on the first screen the ship comes first and the ad second. */
function loadAdSense(client: string): Promise<void> {
  script ??= new Promise((done, failed) => {
    // Non-personalised ads only: the audience includes minors (see README, "Ads").
    window.adsbygoogle = window.adsbygoogle ?? [];
    window.adsbygoogle.requestNonPersonalizedAds = 1;
    const add = () => {
      const el = document.createElement('script');
      el.async = true;
      el.crossOrigin = 'anonymous';
      el.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
      el.onload = () => done();
      el.onerror = () => failed(new Error('ads blocked'));
      document.head.appendChild(el);
    };
    if (document.readyState === 'complete') add();
    else window.addEventListener('load', add, { once: true });
  });
  return script;
}

/**
 * A quiet, labelled place for one ad.
 *  - Its space is there from the start, so nothing jumps when the ad arrives.
 *  - It loads only when the reader gets close.
 *  - No ad to show, or an ad blocker: the space closes if it is still below the screen. If the reader
 *    can already see it, it goes blank and stays, because closing it would move what they are reading.
 * Nothing at all until the publisher id and the ad unit are set, which happens after Google approves the site.
 */
export function AdSlot({ place }: { place: AdPlace }) {
  const box = useRef<HTMLElement>(null);
  const asked = useRef(false);
  const [empty, setEmpty] = useState<false | 'closed' | 'blank'>(false);
  const size = place === 'read' ? 'read' : 'wide';

  useEffect(() => {
    const el = box.current;
    const ins = el?.querySelector('ins');
    if (!el || !ins) return;
    const none = () => setEmpty(el.getBoundingClientRect().top >= window.innerHeight ? 'closed' : 'blank');
    const status = new MutationObserver(() => ins.dataset.adStatus === 'unfilled' && none());
    status.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || asked.current || !ins.offsetWidth) return;
        asked.current = true;
        near.disconnect();
        ins.classList.add('adsbygoogle'); // Google fills the first place with this name, so only the one in reach has it
        loadAdSense(AD_CLIENT).catch(none);
        try {
          (window.adsbygoogle = window.adsbygoogle ?? []).push({});
        } catch {
          none();
        }
      },
      { rootMargin: '300px' },
    );
    near.observe(el);
    return () => {
      near.disconnect();
      status.disconnect();
    };
  }, []);

  if (!hasAd(place) || empty === 'closed') return null;
  return (
    <aside ref={box} className={`${s.wrap} ${place === 'home' ? '' : s[place]} ${empty ? s.blank : ''}`} aria-label="Advertisement">
      <style>{SIZES[size]}</style>
      <span className={s.label}>Advertisement</span>
      {PREVIEW ? <div className={`ark_ad_${size} ${s.preview}`} /> : <ins className={`ark_ad_${size}`} data-ad-client={AD_CLIENT} data-ad-slot={UNIT[place]} />}
    </aside>
  );
}
