import type { ReactNode } from 'react';
import { LORE_PODS, POD_069, type Spot, TOTAL_PODS, formatPod } from '@ark/shared';
import { Button } from '../../components/ui';
import type { PodData } from '../../three/hooks/usePodData';
import s from './Book.module.css';
import { closestFree, exists, isFree, podFor, whereIs } from './findPod';
import { SpotIcon } from './SpotIcon';

export interface Choice {
  /** What is in the box. */
  text: string;
  /** Where the number came from. "start" is the one we put there before anyone touched it. */
  from: Spot | 'start' | 'typed';
}

const SPOTS: { spot: Exclude<Spot, 'surprise'>; title: string }[] = [
  { spot: 'window', title: 'By a window' },
  { spot: 'engine', title: 'By the engines' },
  { spot: 'beside069', title: 'Near Pod 069' },
];

function whyNot(n: number): string {
  if (n === POD_069) return `Pod ${formatPod(n)} is welded shut.`;
  return n in LORE_PODS ? `The ship keeps pod ${formatPod(n)} for itself.` : `Pod ${formatPod(n)} is booked.`;
}

/**
 * One number box for everything: it starts with a random free pod, people can type their own, and the
 * buttons below only fill it in. Nothing is held until "Take pod …" is pressed.
 */
export function NumberPicker({ choice, onChoice, pods, busy, onTake, children }: { choice: Choice; onChoice: (c: Choice) => void; pods: PodData; busy: boolean; onTake: (pod: number) => void; children: ReactNode }) {
  const n = Number(choice.text);
  const free = isFree(n, pods.claimed);
  const other = exists(n) && !free ? closestFree(n, pods.claimed) : null;
  const go = (spot: Spot) => {
    const pod = podFor(spot, pods.claimed);
    if (pod) onChoice({ text: String(pod), from: spot });
  };

  return (
    <>
      <h2 id="pick-title">Which pod do you want?</h2>
      <form
        className={s.pick}
        onSubmit={(e) => {
          e.preventDefault();
          if (free) onTake(n);
          else if (other) onChoice({ text: String(other), from: 'typed' });
        }}
      >
        <label htmlFor="pod-number">Pod number, 1 to {TOTAL_PODS.toLocaleString('en-US')}</label>
        <div className={s.numberRow}>
          <input
            id="pod-number"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="go"
            value={choice.text}
            aria-invalid={choice.text !== '' && !free}
            aria-describedby="pod-status"
            onFocus={(e) => e.target.select()}
            onChange={(e) => onChoice({ text: e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6), from: 'typed' })}
          />
          <button type="button" disabled={busy} onClick={() => go('surprise')}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <circle cx="8.200" cy="8.200" r="1.700" />
              <circle cx="15.800" cy="8.200" r="1.700" />
              <circle cx="12" cy="12" r="1.700" />
              <circle cx="8.200" cy="15.800" r="1.700" />
              <circle cx="15.800" cy="15.800" r="1.700" />
            </svg>
            Random
          </button>
        </div>
        <p id="pod-status" className={free ? s.isFree : s.isNot} role="status">
          {free ? (
            <>
              {pods.ready && <b>Free. </b>}
              {whereIs(n)}.
            </>
          ) : !choice.text ? (
            'Type a number, or press Random.'
          ) : !exists(n) ? (
            `The last pod is number ${TOTAL_PODS.toLocaleString('en-US')}.`
          ) : (
            <>
              <b>{whyNot(n)}</b> {other ? `Closest free: ${formatPod(other)}.` : 'The ship is full.'}
            </>
          )}
        </p>
        <Button type="submit" wide disabled={busy || (!free && !other)}>
          {busy ? 'One moment' : free ? `Take pod ${formatPod(n)}` : other ? `Change to pod ${formatPod(other)}` : 'Take this pod'}
        </Button>
      </form>

      <p className={s.note}>Or let us find one for you:</p>
      <div className={s.spots}>
        {SPOTS.map((x) => (
          <button key={x.spot} type="button" disabled={busy} aria-pressed={choice.from === x.spot} onClick={() => go(x.spot)}>
            <SpotIcon spot={x.spot} />
            {x.title}
          </button>
        ))}
      </div>
      {children}
    </>
  );
}
