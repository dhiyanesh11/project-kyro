/** What a visitor should know about the outside of the ship, top to bottom. `at` is the spot on img/hull.webp, in percent. */
export const PARTS: readonly { name: string; text: string; at: [x: number, y: number] }[] = [
  { name: 'Glass nose', text: 'The bridge looks out through the dark band. The light at the tip stays on until launch.', at: [52.5, 12.8] },
  { name: 'Window decks', text: 'Five bands of portholes. Pods beside them go first, so book early if you want the view.', at: [64.8, 26.9] },
  { name: 'Gold stripe', text: 'Marks the middle of the ship. If you get lost inside, find the stripe and you know where you are.', at: [67, 40.2] },
  { name: 'The hatch', text: 'The only way in. An arm from the launch tower reaches across to meet it.', at: [64.9, 66.1] },
  { name: 'Swept wings', text: 'For landing, not for leaving. Red light on the left, green on the right, the same as a ship at sea.', at: [89.5, 80.4] },
  { name: 'Five engines', text: 'One large, two medium, two small. The pods just above them are warm and never quite silent.', at: [58.4, 92.9] },
];

export const FACTS = [
  { label: 'Where it’s going', value: 'Kepler-452b' },
  { label: 'Where it is now', value: 'On the pad, boarding' },
  { label: 'Leaves', value: 'When it’s full' },
  { label: 'Sleep pods', value: '100,000, one of them sealed' },
  { label: 'Rooms you can walk through', value: 'Nine' },
] as const;

/** Stills from the videos: only what the website doesn't show in 3D itself. */
export const STILLS: readonly { image: string; name: string; text: string }[] = [
  { image: 'pod_shaft', name: 'The pod shaft', text: 'Rings of pods on every level and one glass lift' },
  { image: 'crew_corridor', name: 'Deck 4', text: 'Every glowing capsule is somebody’s bed' },
  { image: 'window_ward', name: 'Window ward', text: 'Asleep with the best view on board' },
  { image: 'radar', name: 'Life-sign radar', text: 'It counts every heartbeat, plus one' },
];
