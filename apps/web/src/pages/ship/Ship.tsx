import { lazy } from 'react';
import { StageShell } from '../../components/StageShell';
import { art } from '../../lib/art';

const ShipStage = lazy(() => import('./ShipStage'));

/** Visiting: look around, see inside, walk the compartments. Nothing can be booked from here. */
export default function Ship() {
  return (
    <StageShell stage={ShipStage} picture={art('/ship/hero.webp')} title="Visit the ship" text="The ARK-100K on its launch pad, in 3D. Walk around it, look through the hull, then step inside one of nine rooms." to="/specs" action="Read about the ship" />
  );
}
