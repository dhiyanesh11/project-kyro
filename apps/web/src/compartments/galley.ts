import type { Compartment } from './types';

/** 3D geometry: blender/compartments/galley.py. Coordinates are metres, y up. */
export const galley: Compartment = {
  slug: 'galley',
  title: 'Galley and pantry',
  subtitle: 'Three meals a day, plus chickpeas',
  about: 'Meals for the crew, from a pantry strapped down for lift-off.',
  facts: ['4 ranges', 'Pantry wall', 'Walk-in fridge'],
  hullY: 3.1,
  spawn: { at: [-3.2, 1.6], yaw: -1.373 },
  walk: [
    { kind: 'rect', x: [-5.8, 5.8], z: [-3.4, -1.1] },
    { kind: 'rect', x: [-5.8, 4.0], z: [1.1, 3.1] },
    { kind: 'rect', x: [-5.8, -2.9], z: [-3.4, 3.1] },
    { kind: 'rect', x: [2.9, 5.8], z: [-3.4, 2] },
  ],
  things: [
    { name: 'Tins', detail: 'Tomatoes, beans, peaches. The labels were chosen so you can tell them apart in low light.', parts: 'tin label_*' },
    { name: 'Jars', detail: 'Spices, pulses, honey and one that nobody will own up to.', parts: 'jar fill_*' },
    { name: 'Sacks', detail: 'Rice, lentils and flour, tied by hand.', parts: 'sack' },
    { name: 'Cartons', detail: 'Crackers, tea and salt. The back row is birthday candles.', parts: 'carton pk_white' },
    { name: 'Basket', detail: 'Brought up from the garden this morning.', parts: 'wicker' },
    { name: 'Pantry shelf', detail: 'A steel lip on every edge keeps the stock in place at lift-off.', parts: 'shelf' },
    { name: 'Cooking range', detail: 'Four of these. One pan of dal feeds sixty.', parts: 'range_dark burner oven_glass knob' },
    { name: 'Burner', detail: 'On low. Someone is making tea.', parts: 'flame' },
    { name: 'Combi oven', detail: 'Bread goes in at four in the morning.', parts: 'ovenwin' },
    { name: 'Chopping board', detail: 'Tomatoes, peppers, limes. Mind the knife.', parts: 'cboard veg*' },
    { name: 'Copper pan', detail: 'Older than the ship.', parts: 'copper' },
    { name: 'Today’s menu', detail: 'Changes every morning. The chickpeas do not.', parts: 'recipe_img bezel' },
    { name: 'Walk-in fridge', detail: 'Two below zero. Prop the door open or you will be in there a while.', parts: 'fridgewin handle' },
    { name: 'Hood lights', detail: 'Bright enough to see when the onions are done.', parts: 'hoodlight' },
    { name: 'Steel counter', detail: 'Eight cooks can work here without touching elbows. In theory.', parts: 'stainless' },
  ],
  doors: [
    { to: 'corridor', at: [-6.3, 2.1, -2.8] },
    { to: 'garden', at: [6.3, 2.1, -2.8] },
  ],
};
