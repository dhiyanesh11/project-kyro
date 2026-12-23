import type { Spot } from '@ark/shared';

/** Drawn like the ship itself: hull white, night, one lamp of colour. */
export function SpotIcon({ spot }: { spot: Exclude<Spot, 'surprise'> }) {
  if (spot === 'window')
    return (
      <svg viewBox="0 0 48 48" aria-hidden>
        <circle cx="24" cy="24" r="22" fill="#dfe5ee" />
        <circle cx="24" cy="24" r="16" fill="#0b1322" />
        <path d="M10 33a16 16 0 0 0 28 0c-8-5-20-5-28 0z" fill="#3f7fae" />
        <circle cx="19" cy="19" r="1.8" fill="#fff" />
        <circle cx="29" cy="16" r="1.3" fill="#fff" />
        <circle cx="31" cy="24" r="1.8" fill="#f2b632" />
        <g fill="#8794ab">
          <circle cx="24" cy="4.8" r="1.4" />
          <circle cx="24" cy="43.2" r="1.4" />
          <circle cx="4.8" cy="24" r="1.4" />
          <circle cx="43.2" cy="24" r="1.4" />
        </g>
      </svg>
    );
  if (spot === 'engine')
    return (
      <svg viewBox="0 0 48 48" aria-hidden>
        <path d="M15 26h18l3 2c0 10-7 12-12 19-5-7-12-9-12-19z" fill="#f2b632" />
        <path d="M19 27h10c1 6-3 8-5 12-2-4-6-6-5-12z" fill="#fff3cf" />
        <path d="M17 6h14l1 7c4 5 6 9 7 15H9c1-6 3-10 7-15z" fill="#dfe5ee" />
        <path d="M13.500 17h21M11 22.500h26" stroke="#8794ab" strokeWidth="2" />
        <rect x="15" y="2" width="18" height="6" rx="1.500" fill="#8794ab" />
      </svg>
    );
  return (
    <svg viewBox="0 0 48 48" aria-hidden>
      <rect x="10" y="2" width="28" height="44" rx="13" fill="#8794ab" />
      <rect x="14.500" y="6.500" width="19" height="35" rx="9" fill="#4a1216" />
      <circle cx="20.500" cy="24" r="2" fill="#ff6a5e" />
      <circle cx="27.500" cy="24" r="2" fill="#ff6a5e" />
      <path d="M8 16.500l32-6M8 38l32-6" stroke="#c3cbd8" strokeWidth="4.500" />
    </svg>
  );
}
