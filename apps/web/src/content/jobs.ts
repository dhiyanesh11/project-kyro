import type { Written } from './types';

/** One written page for each job. Keys match the departments. `room` is the walkable room where it happens. */
export const JOB_TEXT: Record<string, Written & { room: string | null }> = {
  cockpit: {
    room: 'bridge',
    lead: 'You fly the ship. For most of the trip that means watching nine screens and being the calmest person in the room.',
    sections: [
      {
        title: 'What you do',
        text: [
          'There are nine consoles on the [bridge](/ship/rooms/bridge) and each one needs somebody who understands it. Two people follow the course. Two follow the ship. Others take the radar, the weather, the radio and the pod map. Before launch you go through the same checks every day until you could do them in the dark, because one day you might have to.',
          'The busy part is short. Lift-off lasts minutes. You sit strapped in at three times your weight, reading numbers out loud in a normal voice, while everything you own rattles. Then the noise stops, the sky turns black, and the job becomes a different one: small corrections, long shifts, and noticing the one number that has started to drift.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'You come up in the lift, read what the last shift wrote and sit down while the seat is still warm. You check the course against the plan. You check fuel, power, air and pods. You talk to the other departments on the open lines, and the galley tells you what’s for dinner whether you asked or not.',
          'At some point you look up. The whole front wall is glass. Everyone on the flight crew says they stop noticing it, and everyone on the flight crew is lying.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'You don’t need fast hands. You need to be patient, to say “I don’t know” quickly and to check things twice without feeling silly. If you are the person who reads the instructions first and keeps the map on a road trip, this is your seat.',
          'It doesn’t suit people who need something to happen. On a good day, nothing does.',
          'One question comes up every time. The captain’s chair is still empty, and it doesn’t belong to the first person who asks. Nobody has said yet how the captain will be chosen.',
        ],
      },
      {
        title: 'Your first week',
        text: [
          'They won’t let you touch anything. You sit behind someone who knows the desk and you say out loud what each screen is telling you, until nobody corrects you. Then you do it with the lights off. Then with the alarms on.',
          'After that you learn the overhead panel, the row of plain switches above the desks that can fly the ship when the screens can’t. Everybody hates that lesson and everybody passes it, because the alternative is being the one person who never did. By the end of the week you get your own cushion, which matters more than it sounds. The seats were chosen for lift-off and not for comfort.',
          'The last test is the oddest. Someone hands you a paper map of the sky and a pencil and asks where you are.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'When the ship asked for a crew, two dozen people in the comments wanted to fly it. In [Part 2](/story/part-2) you can see the bridge with people at the desks for the first time. The flight crew is also closest to the ship’s instruments, which means they were the first to see the life-sign counter show one heartbeat too many.',
          'If you sleep near the nose you can be at your desk in under a minute. Low pod numbers are at the top of the ship, so choose one of those when you book.',
        ],
      },
    ],
  },
  medbay: {
    room: 'medbay',
    lead: 'You are there when people wake up. Some of them will be fine. Your job is to know which ones.',
    sections: [
      {
        title: 'What you do',
        text: [
          'Long sleep is hard on a body, and [real research](/science/sleep) agrees. When a passenger wakes, somebody has to check their heart, their breathing and whether they remember their own name. Most need an hour of warmth and something to drink. A few need more, and those are the ones you trained for.',
          'The [med bay](/ship/rooms/medbay) has five recovery beds, proper lamps, a cabinet with five years of medicine and a care robot called MED-7. The robot carries things and never gets tired. It doesn’t make decisions. You do.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'You start by counting. Beds, drips, blankets, the drawers of the crash cart in order. Then you look at the pods. Every sleeper on the ship sends a small signal, and a medic goes through the list looking for anyone whose rhythm has changed. It is quiet work, and it matters more than anything that happens on a table under a lamp.',
          'In between you treat what crews always have: cut fingers from the galley, sore backs from the garden, one engineer who touched the glass. You wipe everything down every six hours. You drink a lot of tea.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'People who stay kind when they are tired. You don’t have to love blood. You do have to be all right with being woken up, and with telling somebody the truth in a gentle voice.',
          'It also suits careful people. In a place this far from help, putting things back where they belong saves lives, and the best medic on a ship is often the tidiest one.',
        ],
      },
      {
        title: 'What you learn first',
        text: [
          'Before you treat anyone, you learn the room blindfolded. Which drawer, which hook, how many steps from the door to the red cart. In a real emergency the lights may be off and somebody will be shouting, and your hands need to know the way without you.',
          'Then you learn to wake people. There is an order to it: warmth first, then light, then a voice. The voice says the person’s name and where they are, slowly, and it never says “don’t worry”, because nothing worries people more. New medics practise on each other. It’s hard to keep a straight face, and the older medics say that is the lesson.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'This is the only department the ship asked for by name. In [Part 1](/story/part-1) the narrator walks through the empty room and says it needs medics, and by Part 2 it had them.',
          'Then came the heartbeats. The ship counts every living person on board, and the number came back one too high. When a door has been welded shut from the outside and something behind it has a pulse, someone will ask for a medic. Nobody has asked yet. You may want to read about [Pod 069](/pod-069) before they do.',
        ],
      },
    ],
  },
  garden: {
    room: 'garden',
    lead: 'You grow what the crew eats. It’s the slowest job on the ship, and the one people miss first when it goes wrong.',
    sections: [
      {
        title: 'What you do',
        text: [
          'The [garden](/ship/rooms/garden) is a long hall under violet lamps. Tomatoes, corn, beans and lettuce grow in raised beds, and white towers along the side grow more greens with their roots hanging in mist. You sow, water, thin, tie up, pick and start again. A tray of lettuce takes nine days. Corn takes its time.',
          'You are also part of the life support. Plants take in the air people breathe out and give back oxygen. A garden this size can’t do that for a hundred thousand people ([the sums are here](/science/food)), but it helps, and it makes the air smell of something other than machine.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'You start early because the galley does. The first crate of the day goes through the side door before breakfast. Then you walk the beds and look at leaves. Yellow means one thing, curled edges mean another, and small holes mean somebody brought a passenger on board that isn’t on the list.',
          'The sensors run the water on their own, a cup for each plant per day. You check them anyway. In the afternoon you sow, because an empty tray today is an empty plate next week.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'Patient people and early risers. You will be the only person on board whose clothes are ever really dirty. If you have kept a plant alive on a windowsill for more than a year, you have already passed the entrance test.',
          'It isn’t for anyone who wants quick results. You can’t hurry a tomato, although every new gardener tries.',
        ],
      },
      {
        title: 'Your first tray',
        text: [
          'On day one you get a tray, a packet of lettuce seed and very little advice. The tray is yours. You sow it, you water it, and in nine days either there is salad or there isn’t. Most people water too much. A few get so attached that they ask whether they really have to pick it.',
          'After the lettuce come the towers, where you check roots by opening a small door and looking at them hanging in the mist. Then beans, which climb whatever you give them. Corn is last, because corn needs you to be right about something for two months in a row.',
          'You’ll also learn to taste. A gardener who can tell from one leaf that a bed is short of water saves more food than any sensor.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'The first tour of the ship ends in the garden, with the line about growing your own food. When people picked their jobs in the comments, more of them chose this one than the cockpit. Nobody had expected that. It turned out that plenty of people, offered a spaceship, would like to look after some lettuce.',
          'There is a tradition for you too. Each gardener brings one stone, and it goes into the path between the beds. When the ship lands, the stones get carried out first, and the first path on the new planet is made of them. That is the plan, anyway. Ask about it when you start.',
        ],
      },
    ],
  },
  engineering: {
    room: 'engine',
    lead: 'You keep the reactor calm and the lights on. If you do it well, nobody on board ever thinks about you.',
    sections: [
      {
        title: 'What you do',
        text: [
          'Power, heat, air, water and thrust all start in the [engine bay](/ship/rooms/engine). In its centre a column of plasma hangs between four magnets, and two loops of coolant carry the heat to where it is wanted. Engineers watch it, feed it, tighten things around it and write down what they did.',
          'The rest of the ship is yours as well. A door that won’t seal, a pump that has started to knock, a light on deck 4 that blinks when the lift passes: every small fault ends up on your list. On a ship you can’t replace things, so you learn to repair them.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'There are three seats at the control desk and two people on duty. One of you watches the column. The other does the round: thirty gauges, two coolant loops, the upper gallery, the tanks. Every needle should be in the middle third. You listen as much as you look, because a bearing complains long before it breaks.',
          'Then you swap. The rule about one person always watching has never been broken. It was written down after a test that nobody describes in detail, on the same day that the stools were bolted to the floor.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'People who take things apart to see how they work, and who can also put them back together. You should like finding out why. “It works again” isn’t an answer here if you can’t say what was wrong.',
          'Loud, warm and a little greasy is the usual state of the room. If you sleep badly in silence, ask for a pod with a high number. Those are right above the engines.',
        ],
      },
      {
        title: 'Learning the noise',
        text: [
          'New engineers spend their first shift with their eyes shut. Someone walks you round the ring and stops now and then, and you say what you hear: a pump, a valve, the lift passing three decks up. It feels silly for about an hour. Then one of the sounds changes, very slightly, and your head turns before you know why, and you understand what the exercise was for.',
          'After that come the tools. Every one has a painted outline on the wall, and at the end of a shift no outline may be empty. A missing spanner is a real problem on a ship that is about to weigh three times as much as usual. You don’t go home until it’s found.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'Engineering has the best moment in the story so far. In [Part 1](/story/part-1) the engines are cold, and the narrator makes a deal with the audience: a thousand people, and they turn on. They did. The next time you see the engine bay there is light in the middle of it, people in hard hats around it and sparks coming off a repair arm in the ceiling.',
          'The next step is bigger. At ten thousand the ship takes off, and on that day everything you ever tightened will be tested in about eight minutes.',
        ],
      },
    ],
  },
  library: {
    room: 'lab_library',
    lead: 'You look after everything we wrote down. For a while there was exactly one of you.',
    sections: [
      {
        title: 'What you do',
        text: [
          'The [library](/ship/rooms/lab_library) holds two walls of printed books, chosen for a planet without printers. Your job is to know what’s in them and to find the right page for somebody who is in a hurry. How long do you boil water? Which knot holds a roof? What did people do the last time this happened?',
          'You also write. A ship makes history every day and forgets it by Friday. Someone has to keep the record: who came aboard, what grew, what broke, what we named things. When children on Kepler-452b ask where they come from, the answer will be in your handwriting.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'Open the room, turn on the green lamps, put yesterday’s returns back. The ladder rolls along its rail for the high shelves. In the quiet hours you repair spines and copy pages that are wearing thin.',
          'Visitors come for different reasons. Some want a manual. Some want a novel and pretend they came for a manual. After midnight, people come because the room is warm and has carpet and nobody will ask them anything. You learn to tell which is which, and to put a blanket on the right chair.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'Readers, obviously, but also people who remember where they put things. You need a good memory, a soft voice and firm opinions about folded corners.',
          'You will spend a lot of time alone, and then suddenly be the most important person on the ship because somebody needs page 212.',
        ],
      },
      {
        title: 'The first thing you do',
        text: [
          'You read the catalogue. All of it. It takes about a week, and by the end you know that the ship has eleven books about bread, two about beekeeping and one about how to run a fair election, with a coffee ring on the cover.',
          'Then you choose a shelf to be yours. Everyone who works here has one, and looks after it, and may add a single book from home. That rule is how the library got a joke book, a car manual for a car nobody has and somebody’s grandmother’s recipes, handwritten, with notes in the margin that disagree with each other.',
          'The last thing is the ladder. You will want to ride it along the rail. Everybody does it once. Do it before the readers come in.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'When the ship asked its passengers what they wanted to do, the answers came in by the hundred. Pilots, medics, gardeners, engineers. The library got a handful of readers and one person who actually offered to run it. [Part 2](/story/part-2) lists all the crews one after another and ends with “and one librarian”, which is how a single volunteer became a running joke.',
          'So this is a small team, and it knows it. Join and you’ll be in the first generation. There is also work waiting: the ship’s log was already on board when we arrived, and [Pod 069](/pod-069) was already in it. Somebody should read the rest.',
        ],
      },
    ],
  },
  observation: {
    room: 'observation',
    lead: 'You watch the sky and you help other people see it. It’s the best view on the ship, and you have to share it.',
    sections: [
      {
        title: 'What you do',
        text: [
          'The [observation deck](/ship/rooms/observation) is a glass dome with three telescopes, a star chart in the floor and a bench that goes all the way round. Part of the job is real watching. You measure where the bright stars are, compare them with where they should be and send the difference up to the bridge. Sailors did the same for centuries. It still works when every screen is off.',
          'The other part is people. A ship can feel small after a while. Your room is the cure, so you keep it dark, clean and open, and you know the names of things when someone points.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'You polish the rail, because everybody leans on it. You water seven ferns. You check the telescopes, write down three star positions and draw anything unusual. Then the first visitors come up from the galley with their cups, and somebody asks which one is Kepler-452b, and you show them the gold mark in the floor.',
          'The night shift is the one people fight over. You turn the lights down until the ribs of the dome disappear. For a few hours there is nothing between you and the sky but glass.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'People who look up on the way home. You don’t need to know the constellations yet, but you should want to. It helps if you can explain something without making the other person feel slow.',
          'It isn’t a job for hiding. More passengers pass through this room than any other, and most of them want to talk about home.',
        ],
      },
      {
        title: 'Learning the sky',
        text: [
          'You start with seven stars. Someone turns off the lights, points at seven bright ones and tells you their names. The next night you point and they listen. When you can do it without thinking, you get seven more. It goes faster than you’d expect, because the sky is always in the same order and it has no reason to trick you.',
          'Then you learn to draw. A photograph shows everything the same, and a drawing shows what you noticed. The logbook in this room is full of small pencil sketches, some of them very bad, and all of them useful to the person who came on shift after.',
          'Last comes the hard part: looking at one thing for a whole hour without your phone.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'Your department exists because of the comments. After [Part 1](/story/part-1) asked where people wanted to sleep, more than a hundred and fifty asked for a window. There aren’t that many good windows. So when the count passed five thousand, the ship opened a whole deck made of glass.',
          'It was the most popular choice in the comments by a long way, and it comes with one small mystery. There is a cup of tea on the bench in the observation deck. It’s always warm. The night shift says it isn’t theirs.',
        ],
      },
    ],
  },
  kitchen: {
    room: 'galley',
    lead: 'You cook for everyone who is awake. A crew forgives almost anything except a bad breakfast.',
    sections: [
      {
        title: 'What you do',
        text: [
          'The [galley](/ship/rooms/galley) has four ranges, two ovens, a walk-in fridge and a pantry that covers a wall. You plan the meals, cook them, clean up and count what is left. The counting matters. On Earth a cook who runs out of rice goes to the shop. Here you find out how good the lentils are.',
          'You work with what the [garden](/ship/rooms/garden) sends over. Some mornings that is a crate of perfect tomatoes. Other mornings it’s eleven kinds of lettuce, and you smile and say thank you.',
        ],
      },
      {
        title: 'A normal shift',
        text: [
          'Bread goes in at four. By six the first shift comes through, wanting something hot and not wanting to talk. Lunch is loud. Dinner is the one meal where the night crew and the day crew sit at the same table, so you make it worth staying for.',
          'Between meals you chop. You sharpen knives, wipe steel, turn the tins so the oldest are in front, and taste everything. Today’s menu goes up on the screen each morning. The chickpeas are always on it. You can change how they’re cooked, and people have strong feelings about that, but you can’t take them off.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'People who show they care by putting food in front of someone. You should be quick, clean and hard to upset. If you can make a good meal out of whatever is in the cupboard on a Sunday night, you are more useful on a spaceship than most pilots.',
          'You need to be all right with never being finished. They’ll be hungry again in five hours.',
        ],
      },
      {
        title: 'Your first dish',
        text: [
          'Everybody starts with rice. You make it for sixty, and you make it again until it comes out right without a timer. It sounds like a punishment and it’s really an introduction, because the whole crew comes past while you stand there, and by the end of the week you know every face and what each of them won’t eat.',
          'After rice, the pantry. You learn to plan backwards: what has to be eaten first, what will last, what we can’t replace. A good cook here can look at a wall of tins and see four weeks.',
          'When you’re ready, you cook a dish from home for the whole shift. That’s the real test. People put their forks down and ask where you’re from, and then they tell you where they are from, and dinner takes two hours.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'The kitchen and pantry were added in [Part 2](/story/part-2), once there were enough people aboard to need them. Until then the tour had shown a garden that grew food and nobody to cook it. Only a few people in the comments asked for it, which makes this one of the easiest departments to become known in.',
          'It’s also the room where everybody hears everything. Pilots talk at breakfast. Engineers talk at lunch. If something is going on, the cooks usually know before the bridge does.',
        ],
      },
    ],
  },
  academy: {
    room: 'storage',
    lead: 'Everyone else gets us there. You are the reason we’re still alive a month later.',
    sections: [
      {
        title: 'What you do',
        text: [
          'The survival academy teaches passengers how to live on a planet with no roads, no roofs and no rescue. Shelter, fire, water, food, first aid, finding your way, in that order. You learn it first, then you teach it, because when the doors open there will be a hundred thousand people who have never put up a tent.',
          'The classroom looks ordinary: desks, whiteboards and a screen that says SURVIVAL 101. The other half of the room has a gear wall, a tent and a ring of stones for a fire you’re not allowed to light. The supplies you practise with come from [cargo hold B](/ship/rooms/storage).',
        ],
      },
      {
        title: 'A normal day',
        text: [
          'Mornings are for theory. What makes water safe? How do you tell a cold person from a dangerously cold one? What do you do in the first ten minutes when something goes wrong? Afternoons are for doing it with your hands until it is boring. Tie the knot again. Now with gloves. Now with your eyes shut.',
          'Once a week there is an exercise. The lights go out, somebody reads a problem from a card, and a team that met five minutes ago has to solve it. The people who do best are rarely the strongest. They’re the ones who ask what everybody else can do.',
        ],
      },
      {
        title: 'Who it suits',
        text: [
          'Scouts, hikers, people with a torch in their bag. Also teachers, because knowing how is only half of it. You should stay cheerful when you’re wet.',
          'If you mostly want to see space, choose another job. If you want to be the first to step out of the hatch, this is the queue.',
        ],
      },
      {
        title: 'Week one',
        text: [
          'The first lesson has no equipment in it. You sit in a circle and say what you’re afraid of. Dark, heights, spiders, other people. It goes on a list, and the list becomes the plan for the course. It turns out that fear is much easier to pack for once it has a name.',
          'Then you make a shelter out of one sheet and some string. The first ones fall down. By Friday they don’t, and you sleep in yours, in a classroom, on a spaceship that hasn’t left yet.',
        ],
      },
      {
        title: 'In the videos',
        text: [
          'The academy opened in [Part 2](/story/part-2) together with the kitchen. When the departments went up on the board with their numbers, one of them stood at zero, and it was this one. A hundred people had asked to sleep next to a sealed door with something alive behind it, and not one had asked to learn how to survive.',
          'So you would be among the first. The classroom is the one place on board you can’t walk through yet on this website, but its crates are in the hold and its job is on the list. And at the end of Part 2 the ship asked for volunteers to open a door. If we had to pick a team for that, we would start with people who had taken this class.',
        ],
      },
    ],
  },
};
