import type { Compartment } from './types';

/** 3D geometry: blender/compartments/corridor.py. Coordinates are metres, y up. */
export const corridor: Compartment = {
  slug: 'corridor',
  title: 'Crew deck 4',
  subtitle: 'Sleep pods 109 to 132',
  about: 'Pods line both walls, made up and ready. Each has its own light, straps, pillow and blanket. The number above the door is the one on your booking.',
  facts: ['24 berths on this deck', 'Quilted shells', 'Reading lights'],
  hullY: 2.65,
  spawn: { at: [-10.9, 0], yaw: -1.571 },
  walk: [
    { kind: 'rect', x: [-14, 14], z: [-1.1, 1.1] },
  ],
  things: [
    { name: 'Sleep pod', detail: 'Yours looks like this. You stand in, buckle up, and the shell tilts back at launch.', parts: 'pod_glass pod_pad pod_pad2 pod_shell pod_strap' },
    { name: 'Pillow', detail: 'Goose-free foam. It does not go flat in forty years; they tested it.', parts: 'pod_pillow' },
    { name: 'Blanket', detail: 'Wool, folded in thirds. Rust or slate, depending on the laundry.', parts: 'pod_blanket pod_blanket_b' },
    { name: 'Reading light', detail: 'Fades over ten minutes when you stop turning pages.', parts: 'pod_light' },
    { name: 'Pod number', detail: 'Green means the pod is checked and ready for its passenger.', parts: 'tex_plate_*' },
    { name: 'Pod controls', detail: 'Temperature, light, wake-up time. The lower button calls the med bay.', parts: 'podlcd pod_trim' },
    { name: 'Floor line', detail: 'Follow it in the dark. It leads to the lift.', parts: 'strip_* grate_slat' },
    { name: 'Lift', detail: 'Runs the full height of the ship, nose to engines, in fifty seconds.', parts: 'portal' },
    { name: 'Hull arch', detail: 'One of the ribs that carry the weight of the decks above.', parts: 'steel_dark arch_led pod_frame rail' },
  ],
  doors: [
    { to: 'medbay', at: [-14.8, 2.1, 0] },
    { to: 'galley', at: [14.8, 2.1, 0] },
  ],
};
