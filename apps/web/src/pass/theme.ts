import { DEPARTMENTS } from '@ark/shared';
import { art } from '../lib/art';

/** Each job has its own colour on the pass, taken from its room. Dark enough to print on white. */
const TINTS: Record<string, string> = {
  cockpit: '#e0a11b',
  medbay: '#12978b',
  garden: '#33843f',
  engineering: '#d0672a',
  library: '#8b2a38',
  observation: '#5b4fa6',
  kitchen: '#c43b2c',
  academy: '#6d7a3a',
};

/** Where the picture on the pass starts (share of the poster's height), so the head sits just under the title. */
const CROP: Record<string, number> = { cockpit: 0.31, medbay: 0.17, garden: 0.125, engineering: 0.4, library: 0.245, observation: 0.26, kitchen: 0.09, academy: 0.28 };
export const cropOf = (department: string) => CROP[department] ?? 0.3;

export const tintOf = (department: string) => TINTS[department] ?? '#3d6ea5';
export const jobOf = (department: string) => DEPARTMENTS.find((d) => d.slug === department)?.name ?? 'Passenger';
export const posterUrl = (name: string) => art(`/img/posters/${name}.webp`);
/** Half-size copy for the home page grid. */
export const posterSmallUrl = (name: string) => art(`/img/posters/small/${name}.webp`);
/** Just the face, for picking a job. */
export const faceUrl = (name: string) => art(`/img/posters/face/${name}.webp`);
