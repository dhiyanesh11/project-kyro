import type { Compartment } from './types';

/** 3D geometry: blender/compartments/observation.py. Coordinates are metres, y up. */
export const observation: Compartment = {
  slug: 'observation',
  title: 'Observation deck',
  subtitle: 'The view from the end of the trip',
  about: 'The dome shows the sky as it will look on arrival: Kepler-452b up close and the Milky Way behind it.',
  facts: ['Full glass dome', 'Kepler-452b in view', 'Three telescopes'],
  hullY: 1.25,
  spawn: { at: [-0.9, -2.7], yaw: -2.9 },
  walk: [
    { kind: 'ring', inner: 1.35, outer: 4.8 },
  ],
  things: [
    { name: 'Orrery', detail: 'A model of the Kepler-452 system. The blue ball is the one we want.', parts: 'orrery_* orbit orb_*', near: [0, 1.15, 0, 1] },
    { name: 'Telescope', detail: 'Brass and white enamel, on an oak tripod. Point it left of the planet to find the galactic core.', parts: 'scope scope_dark tripod' },
    { name: 'Star chart', detail: 'Set into the floor. The gold mark is Kepler-452b, in the constellation Cygnus.', parts: 'starchart' },
    { name: 'Bench', detail: 'Follows the curve of the wall so everyone faces out.', parts: 'benchwood cushion' },
    { name: 'Tea, still warm', detail: 'Somebody was just here.', parts: 'cup' },
    { name: 'Fern', detail: 'Seven of these came up from the garden. They like the quiet.', parts: 'leaf_* planter' },
    { name: 'Dome rib', detail: 'Thin steel, so the frame disappears when the lights are low.', parts: 'obs_steel' },
    { name: 'Rail', detail: 'Polished every morning. Everybody leans on it.', parts: 'brass sill sillglow obs_panel obs_wall obs_dark' },
  ],
  doors: [
    { to: 'bridge', at: [7.7, 2.1, 0] },
    { to: 'lab_library', at: [-7.7, 2.1, 0] },
  ],
};
