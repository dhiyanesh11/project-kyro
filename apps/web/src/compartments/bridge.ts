import type { Compartment } from './types';

/** 3D geometry: blender/compartments/bridge.py. Coordinates are metres, y up. */
export const bridge: Compartment = {
  slug: 'bridge',
  title: 'Bridge',
  subtitle: 'Where the ship is flown',
  about: 'The one room that never sleeps. Nine consoles watch the ship while the crew is under, and the captain’s chair faces a glass wall open to the sky.',
  facts: ['9 live consoles', 'Kepler-452b hologram', 'Full-height glass canopy'],
  hullY: 0.75,
  spawn: { at: [-4.4, 2.0], yaw: -1.279 },
  walk: [
    { kind: 'rect', x: [-5.4, -3.3], z: [-5, 5] },
    { kind: 'rect', x: [-3.4, 0.3], z: [-2.6, -0.9] },
    { kind: 'rect', x: [-3.4, 0.3], z: [0.9, 2.6] },
    { kind: 'rect', x: [-1.9, 0.2], z: [-1, 1] },
  ],
  things: [
    { name: 'Captain’s chair', detail: 'Empty until launch day. The arm keys release the launch clamps, so nobody sits here by accident.', parts: 'chair chair_gold' },
    { name: 'Kepler-452b', detail: 'A live model of where we are going: more than a thousand light years out, and about 60% wider than Earth.', parts: 'holo_*', near: [1.2, 1.75, 0, 0.8] },
    { name: 'Navigation screen', detail: 'The planned course. It redraws whenever the launch date moves.', parts: 'scr0_m scr6_m' },
    { name: 'Systems screen', detail: 'Reactor, life support, hull, fuel and pods. Fuel is the one still filling.', parts: 'scr1_m scr7_m' },
    { name: 'Ship plan', detail: 'Every sleep pod on board, drawn as one lit window each.', parts: 'scr2_m' },
    { name: 'Radar', detail: 'Sweeps the air above the pad. Mostly it sees birds.', parts: 'scr3_m scr8_m' },
    { name: 'Radio channels', detail: 'Nine open lines: one per department, one to the pad.', parts: 'scr4_m' },
    { name: 'Weather', detail: 'Wind over the launch site for the next five days.', parts: 'scr5_m' },
    { name: 'Console desk', detail: 'Each desk is bolted to the ribs of the hull so it stays put at 3 g.', parts: 'console deskTop desk_edge br_sill' },
    { name: 'Overhead panel', detail: 'Breakers and backups. You can fly the whole ship from this row if the desks go dark.', parts: 'br_over overscr' },
    { name: 'Canopy frame', detail: 'Steel ribs that hold the glass. The panes are fitted last, two days before launch.', parts: 'br_steel' },
  ],
  doors: [
    { to: 'observation', at: [-5.8, 2.1, 0] },
  ],
};
