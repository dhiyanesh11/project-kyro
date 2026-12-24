import { CANON_DEFAULTS, MILESTONES, milestoneReached, type ShipStatus } from '@ark/shared';

/** The engines run since day 2 of the story. Until the server answers we go by the day the site was built with. */
export const enginesOn = (status: ShipStatus | null): boolean => milestoneReached(MILESTONES[0]!, status?.onBoard ?? 0, status?.day ?? CANON_DEFAULTS.day);
