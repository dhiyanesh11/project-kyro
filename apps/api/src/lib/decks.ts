import layout from '@ark/shared/podLayout';
import { visualIndexOf } from '@ark/shared';

/** Deck 1 is in the nose. A deck is as many rows of pods as the hull has between two ribs. */
const { pods, podSize } = layout as { pods: number[][]; podSize: { DECK_RIB_EVERY_ROWS: number } };
const rowOf = new Map([...new Set(pods.map((p) => p[1]!))].sort((a, b) => a - b).map((y, i) => [y, i]));

export const deckOf = (pod: number): number => Math.floor(rowOf.get(pods[visualIndexOf(pod)]![1]!)! / podSize.DECK_RIB_EVERY_ROWS) + 1;
