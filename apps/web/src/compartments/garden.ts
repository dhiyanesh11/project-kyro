import type { Compartment } from './types';

/** 3D geometry: blender/compartments/garden.py. Coordinates are metres, y up. */
export const garden: Compartment = {
  slug: 'garden',
  title: 'Garden',
  subtitle: 'Lettuce, tomatoes, corn and beans',
  about: 'Violet grow lights over raised beds. Everything green on board starts here.',
  facts: ['3 crop beds', 'Aeroponic towers', 'Drip irrigation'],
  hullY: 3.55,
  spawn: { at: [-8.0, 1.3], yaw: -1.422 },
  walk: [
    { kind: 'rect', x: [-10.6, -9.8], z: [-4.0, 3.0] },
    { kind: 'rect', x: [-10.6, 9.6], z: [-1.75, -0.85] },
    { kind: 'rect', x: [-10.6, 9.6], z: [0.85, 1.75] },
    { kind: 'rect', x: [-10.6, 9.6], z: [-4.1, -3.45] },
  ],
  things: [
    { name: 'Tomatoes', detail: 'Ripe ones go straight to the galley.', parts: 'tomato' },
    { name: 'Corn', detail: 'Planted last, picked first.', parts: 'corn' },
    { name: 'Leafy greens', detail: 'Lettuce and bean plants. A tray is ready every nine days.', parts: 'leaf_g leaf2_g' },
    { name: 'Soil', detail: 'Real soil from four farms, blended. It took a year to agree on.', parts: 'soil' },
    { name: 'Growing tower', detail: 'Roots hang inside in a fine mist. Uses a tenth of the water.', parts: 'towerwhite' },
    { name: 'Grow light', detail: 'Pink because plants mostly use red and blue light.', parts: 'grow' },
    { name: 'Moisture sensor', detail: 'Tells the pipes when to run.', parts: 'sensor nozzle' },
    { name: 'Watering line', detail: 'Drips a cup of water per plant per day.', parts: 'irrig' },
    { name: 'Harvest crate', detail: 'This morning’s pick, waiting for the lift.', parts: 'harv_crate veg*' },
    { name: 'Planter bed', detail: 'Waist height, so nobody’s back gives out.', parts: 'bed bed_led' },
    { name: 'Stepping stone', detail: 'Carried up from a riverbed, one per crew member who asked.', parts: 'stone' },
  ],
  doors: [
    { to: 'galley', at: [-10.8, 2.1, -3.2] },
    { to: 'storage', at: [10.8, 2.1, -3.6] },
  ],
};
