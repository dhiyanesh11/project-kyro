import type { Compartment } from './types';

/** 3D geometry: blender/compartments/storage.py. Coordinates are metres, y up. */
export const storage: Compartment = {
  slug: 'storage',
  title: 'Cargo hold B',
  subtitle: 'What a new town needs on day one',
  about: 'Seeds, water, spares and everything a new world will not have yet.',
  facts: ['4 rack aisles', 'Strapped crates', 'Cargo loader'],
  hullY: 4.0,
  spawn: { at: [-9.2, 3.0], yaw: -1.571 },
  walk: [
    { kind: 'rect', x: [-9.6, -7.9], z: [-5.8, 5.8] },
    { kind: 'rect', x: [-9.6, 6.4], z: [-0.8, 0.8] },
    { kind: 'rect', x: [-9.6, 6.4], z: [-3.8, -2.2] },
    { kind: 'rect', x: [-9.6, 6.4], z: [2.2, 3.8] },
  ],
  things: [
    { name: 'Seed crate', detail: 'Ten thousand varieties, sealed cold.', parts: 'hcb3 hcl3_m' },
    { name: 'Water crate', detail: 'Emergency drinking water. The ship makes its own; this is for the day it cannot.', parts: 'hcb2 hcl2_m' },
    { name: 'Medical crate', detail: 'Goes to the med bay before launch.', parts: 'hcb1 hcl1_m' },
    { name: 'Crate A-01', detail: 'First one loaded, so last one out.', parts: 'hcb0 hcl0_m' },
    { name: 'Cargo loader', detail: 'Lifts two tonnes and drives at walking pace. The beacon means stay clear.', parts: 'loader loadercab mastc amber tyre' },
    { name: 'Barrel', detail: 'Lubricant for the hatch gears. Forty of these.', parts: 'barrel_blue' },
    { name: 'Strapped crate', detail: 'Two straps each. They have to hold at three times normal weight.', parts: 'crate_* strap label pallet' },
    { name: 'Rack', detail: 'Four aisles, bolted to the deck.', parts: 'rack_orange rack_blue hz_k' },
    { name: 'Work light', detail: 'One over every aisle.', parts: 'baylens bayhood' },
    { name: 'Lane marking', detail: 'Walk inside the yellow lines and the loader will miss you.', parts: 'lane' },
  ],
  doors: [
    { to: 'garden', at: [-9.8, 2.1, 6] },
    { to: 'engine', at: [9.8, 2.1, -5] },
  ],
};
