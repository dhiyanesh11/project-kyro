import { fmt } from '../lib/format';
import { useShipStatus } from '../lib/useShipStatus';
import { Pill } from './ui';

/** A tiny crowd reads as an empty room, so below this we say boarding is open instead of giving a number. */
export const COUNT_FROM = 25;

/** The only number we ever show is real: registered passengers, live. */
export function HudPill() {
  const s = useShipStatus();
  return <Pill live={!!s}>{!s ? 'Connecting' : `Day ${s.day}, ${s.onBoard >= COUNT_FROM ? `${fmt(s.onBoard)} aboard` : 'boarding open'}`}</Pill>;
}
