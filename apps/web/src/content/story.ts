import type { Written } from './types';

/** The text of each episode page. Keys match episodes.ts. */
export const EPISODE_TEXT: Record<string, Written> = {
  'part-1': {
    lead: 'Part 1 of the ARK-100K story. The ship is ready, the beds are made, and there is nobody on board. Almost nobody.',
    sections: [
      {
        title: 'The ship',
        text: [
          'It stands on a launch pad at the edge of a city, taller than anything around it. From outside it is white and silver with a gold stripe round the middle and rows of small round windows. If you could look through the hull you would see what it is really made of: beds. A hundred thousand sleep pods, stacked in rings around one enormous shaft, from the nose down to the engines.',
          'Every one of them is empty. The lights are on, the blankets are folded, the glass lift goes up and down with nobody inside. The tour takes you across the bridges and along the corridors, and the only footsteps are yours.',
        ],
      },
      {
        title: 'The trip',
        text: [
          'The ship was built for a single journey, to a planet called Kepler-452b. It is a [real place](/kepler-452b), as far as anyone can tell: bigger than Earth, going round a star very like our sun, so far away that light needs well over a thousand years to get here. No one has ever set foot on it.',
          'There is a condition. The ship won’t leave until it’s full. It isn’t a rule that somebody can bend. The launch clamps are locked, and the sign on the tower says so.',
          'So who’s going? The answer in the video is one word long. You. Everyone who follows gets a pod, and the pod gets their name.',
        ],
      },
      {
        title: 'What’s waiting inside',
        text: [
          'The rooms are ready too. There is a wooden [library](/ship/rooms/lab_library) with its lamps already lit. There is a [med bay](/ship/rooms/medbay) full of equipment and care robots and not a single medic. There is a [garden](/ship/rooms/garden) where the passengers will grow their own food, once there are passengers.',
          'Then the ship tells you how it works. At a thousand people, the engines turn on. At ten thousand, it takes off. At a hundred thousand, it arrives. You see each of those moments as if it had already happened: the first light under the nozzles, the pad disappearing in smoke, a long evening on a planet with a dark red sky.',
        ],
      },
      {
        title: 'The one that was already there',
        text: [
          'The last part is quieter. There is one more thing about the ship, and the narrator has been putting it off.',
          'When they found it, the log had already been started. Most of it was blank. One line was filled in. Pod 069: logged, and sealed. The corridor that leads there is lit in red. The door has been welded shut, and the weld is on the outside. Behind the glass there is a shape with a hood, standing very still.',
          'Pick your spot, the narrator says. By the windows. Next to the engines. Or right beside 069. And take your pod before it wakes up.',
          'In the last second, two eyes open.',
        ],
      },
      {
        title: 'After the video',
        text: [
          'Hundreds of people answered. They picked jobs, window seats, lucky numbers and, more often than anyone expected, the bed next to the sealed one. Their comments became the plot of [Part 2](/story/part-2). Everything we know about the sealed door is collected on the page about [Pod 069](/pod-069).',
        ],
      },
    ],
  },
  'part-2': {
    lead: 'Part 2 of the ARK-100K story. The beds are filling up, everybody has a job, and the numbers don’t add up.',
    sections: [
      {
        title: 'Five thousand, two hundred and eighty-six',
        text: [
          'It starts where the first part did, with the empty shaft and a counter at zero. Then the counter begins to move. Pods light up gold, first one by one and then in whole rows, until the number stops at 5,286. That is five percent of the ship.',
          'The corridors that were silent on day one have names on the doors now. The engines are on, because a thousand people came aboard and that was the deal. You see the [engine bay](/ship/rooms/engine) with a column of light in the middle and engineers in hard hats around it.',
        ],
      },
      {
        title: 'Everybody picks a job',
        text: [
          'The people who answered the first video did more than say yes. They said what they wanted to do. So the ship put up a board. Pilots for the cockpit. Medics for the med bay. Gardeners to grow the food. Engineers for the reactor. And one librarian.',
          'Some didn’t want a job as much as a view. More than a hundred asked for a window, and there are only so many of those, so at five thousand the ship opened the [observation deck](/ship/rooms/observation): a glass dome that belongs to everyone. A kitchen and pantry came next, because gardeners without cooks only get you salad. Then came a survival academy, whose class list was completely empty.',
          'A lot of people asked for a particular number. Pod 067 was gone before anybody could blink. Of course it was.',
        ],
      },
      {
        title: 'The neighbours',
        text: [
          'And then there were the people who asked for the bed next to 069. There are exactly two of those, 068 and 070, and dozens of names on the list. They had seen the red corridor and the welded door, and their answer was: closer, please.',
          'It’s funny until the lights go down.',
        ],
      },
      {
        title: 'The count',
        text: [
          'The ship checks on its passengers. A green line sweeps across a screen, and for every sleeping person there is one small dot and one heartbeat. It counts all of them, the way you would count children on a school trip.',
          'Five thousand, two hundred and eighty-six people are on the list.',
          'The ship counts five thousand, two hundred and eighty-six heartbeats. Plus one.',
          'The extra one isn’t in a corridor or behind a wall. The dot is red, and it’s inside Pod 069.',
        ],
      },
      {
        title: 'What happens next',
        text: [
          'Part 2 ends with a request. The ship needs volunteers to check inside. That’s where the story stands today: a door that was closed from the outside, something behind it with a pulse, and a list of people who might be willing to open it.',
          'A note about the numbers. The 5,286 in the video was the number of people following the channel on the day it was made. The count on this website is a different one. It only includes people who have booked a pod here and confirmed their email, so it started again from zero, and every one of them has a [boarding pass](/book).',
          'If you came in late, start with [Part 1](/story/part-1). If you want to know what everybody else has noticed about the door, read about [Pod 069](/pod-069).',
        ],
      },
    ],
  },
};
