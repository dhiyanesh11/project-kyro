import type { Section } from './types';

/** Text on the pages that are mostly pictures: /specs, /crew and /story. */
export const SHIP_TEXT: readonly Section[] = [
  {
    title: 'How it’s laid out',
    text: [
      'Think of the ship as a tower that happens to have wings. The nose is the top floor, the engines are the cellar, and “down” always means toward the engines. One tall shaft runs through the middle. The sleep pods are stacked around it in rings, with bridges across, and a single glass lift goes from top to bottom in fifty seconds.',
      'Pod numbers follow the same idea. Low numbers are near the nose, where it’s quiet and the view is best. High numbers are close to the engines, where it’s warm and you can feel a hum through the pillow. Neither end is better. If you have cold feet, book high.',
      'The nine rooms sit between the pods, in the order in which you’d walk through them. The bridge comes first, with the observation deck right below. Then come the library, the med bay and the crew deck in the quiet middle, then the galley, the garden and the cargo hold, and at the very bottom the engine bay. Each door leads to the next room, so you can walk the whole ship without using the lift.',
    ],
  },
  {
    title: 'Built for one bad minute',
    text: [
      'Most of the strange details on board have the same explanation. At lift-off everything weighs about three times what it should. That’s why the desks on the [bridge](/ship/rooms/bridge) are bolted to the ribs, why the shelves in the [galley](/ship/rooms/galley) have a steel lip, why every crate in the [hold](/ship/rooms/storage) has two straps, and why the pods tilt back so that the push comes through your back and not your knees.',
      'Afterwards comes the long part, and for that the ship needs to look after itself. The [reactor](/ship/rooms/engine) sends its heat up to the pods. The [garden](/ship/rooms/garden) feeds the people who are awake. Air and water go round and round. If you’d like to know which parts of this could work, we wrote down [the real science](/science), including the bits that don’t flatter us.',
    ],
  },
  {
    title: 'What it can’t do',
    text: [
      'It can’t turn quickly, stop for lunch or come back. It has no weapons, because nobody could think of anything to point them at. It has no swimming pool either, so don’t pack for one.',
      'It also can’t open [Pod 069](/pod-069). The ship knows it’s there, counts it with the others and has never explained it. You can see it on the hull if you switch on the X-ray view: one red light, near the top.',
    ],
  },
];

export const CREW_TEXT: readonly Section[] = [
  {
    title: 'How to choose',
    text: [
      'Don’t start with the job that sounds most important. Start with the hours. Do you like it when something happens all the time, or when nothing happens and it’s your fault if it does? The [flight crew](/crew/cockpit) and the [engineers](/crew/engineering) spend most of their day making sure that nothing happens. In the [kitchen](/crew/kitchen) it’s never quiet.',
      'Then think about who you’d like to be with. [Medics](/crew/medbay) see people on their worst day. The [survival academy](/crew/academy) gets them when they’re nervous and about to be brave. If you’d rather have plants for company, the [garden](/crew/garden) is hiring, and there’s one chair in the [library](/crew/library) for someone who prefers books to both.',
      'And if you can’t decide, take the [observation deck](/crew/observation). Somebody has to look out of the window, and it’s the only job where you can’t do it wrong.',
    ],
  },
  {
    title: 'What a job gets you',
    text: [
      'You choose a job when you [book a pod](/book). It’s printed on your boarding pass in its own colour, and it stays yours like the pod does. There are no better or worse ones, no levels to unlock and nothing to buy.',
      'The jobs came out of the comments. When the first video asked who would do what, people answered in the hundreds, and the ship was changed to fit. The academy opened because somebody has to teach a hundred thousand people how to stay alive after landing. And there is one librarian because exactly one person offered to run the library.',
    ],
  },
];

export const STORY_RULES: Section = {
  title: 'What decides the next part',
  text: [
    'Two things move the story on. One is the number of people. At a thousand the engines came on. At five thousand the observation deck, the kitchen and the survival academy opened. The next step is ten thousand, when the ship is supposed to leave the pad, and the last one is a hundred thousand.',
    'The other is what you write. What people ask for in the comments ends up on the ship, whether it’s the thing everybody wants or one idea so odd that it has to be in there. Your name can end up in a video too, but only if you’ve [switched it on](/privacy) yourself.',
    'If you’re new here, start with part 1. It takes about three minutes to read, and part 2 won’t make much sense without the door at the end of it. Then have a look at [Pod 069](/pod-069), where we collect everything that is known about that door.',
  ],
};
