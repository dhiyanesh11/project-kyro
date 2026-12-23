import type { Compartment } from './types';

/** 3D geometry: blender/compartments/medbay.py. Coordinates are metres, y up. */
export const medbay: Compartment = {
  slug: 'medbay',
  title: 'Med bay',
  subtitle: 'For sleepers who wake up wrong',
  about: 'Where the ship looks after sleepers who wake up wrong.',
  facts: ['5 recovery beds', 'Surgical lamps', 'Care robot MED-7'],
  hullY: 2.2,
  spawn: { at: [-1.0, -0.6], yaw: -3.142 },
  walk: [
    { kind: 'rect', x: [-6.5, 6.5], z: [-0.4, 1.8] },
    { kind: 'rect', x: [-5.8, 1.8], z: [-3.4, -0.3] },
  ],
  things: [
    { name: 'Recovery bed', detail: 'Where you spend your first hour after waking. It warms you slowly.', parts: 'mattress blanket' },
    { name: 'Vitals monitor', detail: 'Heart, oxygen, breathing. The traces are a self-test: the bed is empty.', parts: 'vit0_img vit1_img vit2_img vit3_img vit4_img bezel' },
    { name: 'Crash cart', detail: 'Everything for the first four minutes of an emergency, in the order you need it.', parts: 'cart_red drawer' },
    { name: 'MED-7', detail: 'A care robot. It works nights, and hums.', parts: 'visor tablet', near: [2.5, 1.1, -1.6, 0.75] },
    { name: 'Curtain', detail: 'Pulled round the bed when someone needs a minute.', parts: 'curtain' },
    { name: 'Exam light', detail: 'Turns to follow the doctor’s hands.', parts: 'oplamp' },
    { name: 'Medicine cabinet', detail: 'Five years of supplies, sorted by how fast they are needed.', parts: 'cabglass bottle' },
    { name: 'Drip bag', detail: 'Salt, sugar and water. Long sleep dries you out.', parts: 'ivbag' },
    { name: 'Sample vials', detail: 'Labelled by pod number. None are filled yet.', parts: 'vial*' },
    { name: 'Basin', detail: 'Wash first. It is written on the wall for a reason.', parts: 'basin' },
    { name: 'Red cross', detail: 'Lit day and night, so you can find it half asleep.', parts: 'cross' },
    { name: 'Medical steelwork', detail: 'Rails, stands and trim. Wiped down every six hours.', parts: 'med_steel med_white teal tealglow' },
  ],
  doors: [
    { to: 'corridor', at: [-6.8, 2.1, 0] },
    { to: 'lab_library', at: [6.8, 2.1, 2.5] },
  ],
};
