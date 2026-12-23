import { useCallback, useEffect, useMemo, useState } from 'react';
import { LORE_PODS, type MeUser, type VisualPodDetail } from '@ark/shared';
import { api } from '../../lib/api';
import { neighbour, podGrid } from '../../three/hull';
import s from './Book.module.css';

type SeatState = 'free' | 'taken' | 'held' | 'closed' | 'mine';
const LABEL: Record<SeatState, string> = { free: 'Free', taken: 'Booked', held: 'Being booked', closed: 'Not available', mine: 'Your pod' };

/**
 * One section of the hull as a stadium-style seat map. Seats carry no numbers:
 * green-lit means free. The pod number appears once you pick one.
 */
export function SeatPicker({ visual, user, busy, onVisual, onPick }: { visual: number; user: MeUser | null; busy: boolean; onVisual: (v: number) => void; onPick: (pod: number) => void }) {
  const [detail, setDetail] = useState<VisualPodDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const deck = podGrid().deckOf[visual]! + 1;

  const load = useCallback(() => {
    api.get<VisualPodDetail>(`/ship/visual/${visual}`).then(
      (d) => {
        setDetail(d);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, [visual]);

  useEffect(() => {
    setDetail(null);
    load();
    const t = setInterval(load, 8000); // seats change live
    return () => clearInterval(t);
  }, [load]);

  const rows = useMemo(() => {
    if (!detail) return [];
    const byPod = new Map(detail.pods.map((p) => [p.pod, p]));
    const seats: { n: number; state: SeatState; name: string | null }[] = [];
    for (let n = detail.range[0]; n <= detail.range[1]; n++) {
      const p = byPod.get(n);
      let state: SeatState = 'free';
      if (user?.pod?.number === n) state = 'mine';
      else if (p?.status === 'sealed' || p?.status === 'reserved' || n in LORE_PODS) state = 'closed';
      else if (p?.status === 'held') state = 'held';
      else if (p?.status === 'claimed') state = 'taken';
      seats.push({ n, state, name: p?.name ?? null });
    }
    const per = seats.length > 18 ? [6, 7, seats.length - 13] : [Math.ceil(seats.length / 2), Math.floor(seats.length / 2)];
    let i = 0;
    return per.map((k) => seats.slice(i, (i += k)));
  }, [detail, user]);

  return (
    <div>
      <div className={s.sectionHead}>
        <strong>Deck {deck}</strong>
        <div className={s.move} role="group" aria-label="Look at the next section">
          {(['left', 'up', 'down', 'right'] as const).map((d) => (
            <button key={d} onClick={() => onVisual(neighbour(visual, d))} aria-label={`Section ${d}`}>
              <svg viewBox="0 0 16 10" aria-hidden style={{ rotate: { up: '180deg', left: '90deg', right: '-90deg', down: '0deg' }[d] }}>
                <path d="M2 2l6 6 6-6" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div className={s.cabin}>
        {!detail && <p>{failed ? 'Could not load this section.' : 'Loading seats'}</p>}
        {rows.map((row, r) => (
          <div key={r} className={s.row}>
            {row.map((seat, i) => (
              <button
                key={seat.n}
                className={`${s.seat} ${s[seat.state]}`}
                disabled={busy || seat.state !== 'free'}
                onClick={() => onPick(seat.n)}
                title={seat.name ? `@${seat.name}` : LABEL[seat.state]}
                aria-label={`Row ${r + 1}, seat ${i + 1}: ${seat.name ? `@${seat.name}` : LABEL[seat.state]}`}
              />
            ))}
          </div>
        ))}
      </div>
      <ul className={s.key}>
        <li><i className={s.free} />Free</li>
        <li><i className={s.taken} />Booked</li>
        <li><i className={s.held} />Being booked</li>
        {user?.pod && <li><i className={s.mine} />Yours</li>}
      </ul>
    </div>
  );
}
