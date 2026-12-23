import { bridge } from './bridge';
import { corridor } from './corridor';
import { engine } from './engine';
import { galley } from './galley';
import { garden } from './garden';
import { labLibrary } from './lab_library';
import { medbay } from './medbay';
import { observation } from './observation';
import { storage } from './storage';
import { art } from '../lib/art';
import type { Compartment } from './types';

/** Add a compartment: one file here, one in blender/compartments, then list it below (nose to engines). */
export const COMPARTMENTS: readonly Compartment[] = [bridge, observation, labLibrary, medbay, corridor, galley, garden, storage, engine];

export const compartment = (slug: string | undefined) => COMPARTMENTS.find((c) => c.slug === slug);
export const thumbUrl = (slug: string) => art(`/ship/rooms/thumb/${slug}.webp`);
