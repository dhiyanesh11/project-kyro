import type { Compartment } from './types';

/** 3D geometry: blender/compartments/lab_library.py. Coordinates are metres, y up. */
export const labLibrary: Compartment = {
  slug: 'lab_library',
  title: 'Library',
  subtitle: 'Paper books for a planet without printers',
  about: 'Printed books for a planet without printers. Green lamps, long desks and a ladder on a brass rail.',
  facts: ['Two walls of shelves', '8 reading desks', 'Brass ladder rail'],
  hullY: 1.75,
  spawn: { at: [-5.0, 0], yaw: -1.571 },
  walk: [
    { kind: 'rect', x: [-6.6, 5.2], z: [-0.9, 0.9] },
    { kind: 'rect', x: [-6.6, -6.0], z: [-3.9, 3.9] },
    { kind: 'rect', x: [-6.6, 6.5], z: [-3.9, -3.45] },
    { kind: 'rect', x: [-6.6, 6.5], z: [3.45, 3.9] },
    { kind: 'rect', x: [6.1, 6.6], z: [-3.9, 3.9] },
  ],
  things: [
    { name: 'Shelves', detail: 'Printed on purpose. Paper still works when the power does not.', parts: 'books_m' },
    { name: 'Reading desk', detail: 'Oak, with room for two. Someone left their place marked.', parts: 'oak' },
    { name: 'Open book', detail: 'A field guide to birds. There may not be any where we are going.', parts: 'paper cup' },
    { name: 'Stack of returns', detail: 'Waiting for the librarian, who takes her time.', parts: 'book0 book1 book2 book3' },
    { name: 'Desk lamp', detail: 'Green glass, warm bulb. Pull the chain.', parts: 'bankerglass pendlamp' },
    { name: 'Globe', detail: 'Earth, as it was the year the keel was laid.', parts: 'globe' },
    { name: 'Chair', detail: 'Leather. It creaks, so everyone knows when you leave.', parts: 'chairleather' },
    { name: 'Clock', detail: 'Runs on ship time. Nobody has agreed what that is yet.', parts: 'hand', near: [6.95, 3.2, -2.6, 0.7] },
    { name: 'Ladder rail and brass', detail: 'The ladder rolls the full length of the wall.', parts: 'brass' },
    { name: 'Carpet', detail: 'Laid to keep footsteps quiet.', parts: 'carpet' },
    { name: 'Panelling', detail: 'Walnut over steel. The only wood on the ship that is not a crate.', parts: 'lib_wall coffer lib_ceil' },
  ],
  doors: [
    { to: 'medbay', at: [-6.8, 2.1, 3] },
    { to: 'observation', at: [6.8, 2.1, 3] },
  ],
};
