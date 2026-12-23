import { lazy } from 'react';
import { HOLD_MINUTES } from '@ark/shared';
import { StageShell } from '../../components/StageShell';
import { art } from '../../lib/art';

const BookStage = lazy(() => import('./BookStage'));

export default function Book() {
  return (
    <StageShell stage={BookStage} picture={art('/ship/hero.webp')} title="Book your pod" text={`Choose a sleep pod on the hull and a job on board. We hold the pod for ${HOLD_MINUTES} minutes while you make your account. It’s free, and it’s one pod per passenger.`} to="/crew" action="See the eight jobs" />
  );
}
