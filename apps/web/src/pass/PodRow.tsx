import { formatPod, type NextDoor } from '@ark/shared';
import s from './pass.module.css';

type Look = NextDoor['state'] | 'you';

/** One sleep pod seen from the corridor: somebody asleep, an empty bed, or a welded door. */
export function PodDoor({ look, blanket }: { look: Look; blanket: string }) {
  const asleep = look === 'booked' || look === 'you';
  const lamp = { free: '#55c98c', you: '#86d3e6', booked: '#f2b632', held: '#f2b632', sealed: '#ef6461' }[look];
  return (
    <svg viewBox="0 0 120 172" aria-hidden>
      <rect x="4" y="4" width="112" height="164" rx="50" fill={look === 'sealed' ? '#7b8395' : '#dfe5ee'} />
      <rect x="4" y="4" width="112" height="164" rx="50" fill="none" stroke="#0b1322" strokeOpacity="0.22" strokeWidth="3" />
      <rect x="17" y="17" width="86" height="126" rx="38" fill={look === 'sealed' ? '#4a1216' : asleep ? '#3b3420' : '#12203a'} />
      {look === 'sealed' ? (
        <g fill="#8d96a8">
          <rect x="6" y="52" width="108" height="15" rx="3" transform="rotate(-13 60 60)" />
          <rect x="6" y="94" width="108" height="15" rx="3" transform="rotate(11 60 102)" />
          <circle cx="50" cy="82" r="4" fill="#ff6a5e" />
          <circle cx="70" cy="82" r="4" fill="#ff6a5e" />
        </g>
      ) : (
        <g>
          <clipPath id={`w-${look}`}>
            <rect x="17" y="17" width="86" height="126" rx="38" />
          </clipPath>
          <g clipPath={`url(#w-${look})`}>
            {asleep && <circle cx="60" cy="14" r="62" fill="#f2b632" opacity="0.3" />}
            <rect x="29" y="38" width="62" height="36" rx="14" fill={asleep ? '#fff6e2' : '#8fa2c4'} />
            {asleep && (
              <g>
                <circle cx="60" cy="62" r="22" fill="#c98f63" />
                <path d="M38 60a22 22 0 0 1 44 0c-8-9-14-11-22-11s-14 2-22 11z" fill="#2c1d18" />
                <path d="M47 65q4 4 8 0M65 65q4 4 8 0M56 74q4 3 8 0" fill="none" stroke="#2c1d18" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            )}
            <path d={asleep ? 'M10 92q50-17 100 0v60H10z' : 'M10 108q50-9 100 0v50H10z'} fill={asleep ? blanket : '#2b4068'} />
          </g>
        </g>
      )}
      <circle cx="60" cy="155" r="5.5" fill={lamp} />
    </svg>
  );
}

const WORD = { free: 'Free', booked: 'Booked', held: 'Being booked', sealed: 'Sealed' } as const;

/** Your pod with the one on either side. */
export function PodRow({ pod, name, nextDoor, tint }: { pod: number; name: string; nextDoor: NextDoor[]; tint: string }) {
  const doors = [...nextDoor.map((n) => ({ ...n, look: n.state as Look, text: n.name ?? WORD[n.state] })), { pod, look: 'you' as Look, text: name }].sort((a, b) => a.pod - b.pod);
  return (
    <ul className={s.doors}>
      {doors.map((d) => (
        <li key={d.pod} className={d.look === 'you' ? s.mine : d.look === 'free' ? s.free : ''}>
          <PodDoor look={d.look} blanket={d.look === 'you' ? tint : '#3d5786'} />
          <strong>{formatPod(d.pod)}</strong>
          <span>{d.text}</span>
        </li>
      ))}
    </ul>
  );
}
