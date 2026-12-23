import { useMemo } from 'react';
import { BoardingPass } from './BoardingPass';
import type { PassData } from './drawPass';

/** What a boarding pass looks like, for people who don't have one yet. Its code opens the booking page. */
export default function SamplePass() {
  const data = useMemo<PassData>(() => ({ pod: 418, deck: 1, department: 'garden', name: 'Your name', boardingNo: null, boardedAt: null, link: `${window.location.origin}/book` }), []);
  return <BoardingPass data={data} />;
}
