import type { Compartment } from './types';

/** 3D geometry: blender/compartments/engine.py. Coordinates are metres, y up. */
export const engine: Compartment = {
  slug: 'engine',
  title: 'Engine bay',
  subtitle: 'The reactor that runs everything',
  about: 'A column of plasma, squeezed by four magnets and never touching the glass. It lights the ship, warms the pods and feeds the engines.',
  facts: ['Four copper magnets', 'Two coolant loops', 'Two service galleries'],
  hullY: 4.7,
  spawn: { at: [-4.1, 2.3], yaw: -1.06 },
  walk: [
    { kind: 'ring', inner: 3.5, outer: 5.05 },
  ],
  things: [
    { name: 'Plasma column', detail: 'Hydrogen at 4,210 kelvin. The magnets pinch it thin in the middle, where most of the power is made.', parts: 'plasma_core' },
    { name: 'Reactor glass', detail: 'Fused quartz, a hand’s width from the plasma. It stays cool enough to touch. Please do not.', parts: 'coreglass' },
    { name: 'Magnet coil', detail: 'Four turns of copper as thick as your wrist. Lose one and the column stops by itself.', parts: 'rx_copper rx_white' },
    { name: 'Reactor frame', detail: 'The base and crown clamp the column from both ends. Thirty-six bolts each.', parts: 'rx_dark rx_steel rx_lamp', near: [0, 0.7, 0, 1.9] },
    { name: 'Coolant line', detail: 'Blue is cold going in. Bare steel is hot coming out.', parts: 'pipe_blue' },
    { name: 'Valve', detail: 'A quarter turn is enough. Red means ask Engineering first.', parts: 'valve' },
    { name: 'Pressure gauges', detail: 'All in the middle third, which is where you want them.', parts: 'dial gboard' },
    { name: 'Control desk', detail: 'Three seats, two people. One always watches the column.', parts: 'console deskTop reactor_img' },
    { name: 'Coolant tank', detail: 'Holds six thousand litres. It is quieter when full.', parts: 'tank' },
    { name: 'Stool', detail: 'Bolted down after the last test.', parts: 'stool' },
    { name: 'Service gallery', detail: 'A walkway for the crew who look after the upper magnets.', parts: 'gal_grate glight' },
    { name: 'Handrail', detail: 'Yellow marks the edge of the safe zone.', parts: 'en_yellow' },
    { name: 'Floor light', detail: 'Glows while the reactor is running, so you know from the doorway.', parts: 'trench' },
    { name: 'Riser', detail: 'Heat goes up to the pods, waste heat goes down to the engines.', parts: 'pipe_cream brass rx_steel' },
    { name: 'Cable', detail: 'Carries enough current for a small town. Do not trip on it.', parts: 'cable' },
  ],
  doors: [
    { to: 'storage', at: [-8.7, 2.1, 0] },
  ],
};
