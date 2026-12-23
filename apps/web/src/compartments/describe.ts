import type { Compartment, Thing } from './types';

/** Fittings that appear in more than one compartment. */
const SHARED: Thing[] = [
  { name: 'Fire extinguisher', detail: 'Checked monthly. The tag says this one is good until launch.', parts: 'ext_red ext_blk' },
  { name: 'Air vent', detail: 'Fresh air every four minutes. That low hum is this.', parts: 'vent_*' },
  { name: 'Access panel', detail: 'Wiring and valves for this section. Green light means closed properly.', parts: 'acc_* led_*' },
  { name: 'Pipes', detail: 'Water, air and power, running the length of the ship.', parts: 'cond_* clamp' },
  { name: 'Control keys', detail: 'Lit keys do something. Dark ones are waiting for launch day.', parts: 'key_*' },
  { name: 'Room sign', detail: 'Same lettering on every deck, so you can find your way half asleep.', parts: 'tex_sign_*' },
  { name: 'Door sill', detail: 'Striped so you lift your feet. The door seals airtight in under a second.', parts: 'hz_y' },
  { name: 'Ceiling light', detail: 'Follows the hour: cool in the morning, warm by evening.', parts: 'panel_* cor_light clamp_l' },
];

const matches = (parts: string, material: string) =>
  parts.split(' ').some((p) => (p.endsWith('*') ? material.startsWith(p.slice(0, -1)) : p === material));

export function describe(room: Compartment, material: string, x: number, y: number, z: number): Thing | null {
  const close = room.things.find((t) => t.near && Math.hypot(t.near[0]! - x, t.near[1]! - y, t.near[2]! - z) < t.near[3]!);
  return close ?? room.things.find((t) => matches(t.parts, material)) ?? SHARED.find((t) => matches(t.parts, material)) ?? null;
}

export const isDoor = (material: string) => material.startsWith('door_');
