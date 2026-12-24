import type { Written } from './types';

/** The text under each walkable room. Keys match the compartments. The list of things in the room comes from its compartment file. */
export const ROOM_TEXT: Record<string, Written> = {
  bridge: {
    lead: 'Nine consoles, one empty chair and a wall of glass. This is the highest room in the ship and the only one that never goes dark.',
    sections: [
      {
        title: 'Flying something this big',
        text: [
          'Nobody steers the ARK-100K the way you steer a car. The ship weighs too much to change its mind quickly, so the work on the bridge is mostly watching. Two consoles follow the planned course. Two follow the ship itself: reactor, life support, hull, fuel and pods. The rest keep an eye on the sky over the pad, the weather for the next five days and nine open radio lines, one for each department and one for the tower outside.',
          'The desks stand in rows and every one is bolted to the ribs of the hull. At lift-off everything on board weighs about three times what it should, and a loose desk at three times its weight is a problem for whoever sits below it.',
          'If all nine go dark at once, look up. The overhead panel holds the breakers and a backup for every important switch. It is slower and it hurts your neck, but one person can fly the ship from that row.',
        ],
      },
      {
        title: 'The chair',
        text: [
          'The captain’s chair faces the glass and it is empty. With a hundred thousand beds to fill, even the best seat on the ship is still going spare. The keys on its arms release the launch clamps, which is why there is a rail around it and why nobody sits down to have their picture taken.',
          'In front of it floats a model of Kepler-452b, turning slowly. It is there so the crew can see where they are going long before the real thing is more than a dot. The [real planet](/kepler-452b) is about 60 percent wider than Earth, and there is a real argument among astronomers about how sure we can be that it exists. The bridge has decided to be optimistic.',
        ],
      },
      {
        title: 'What to do in here',
        text: [
          'Start at the door and walk along the back row, where you can read every screen over somebody’s shoulder. Then take one of the two aisles down to the glass. On the ground the view is the launch tower and the city lights. Look up instead: that is the direction that matters.',
          'If this is the room you want to work in, join the [flight crew](/crew/cockpit). When you are done, the only door leads down to the observation deck, where the same sky comes with benches.',
        ],
      },
    ],
  },
  observation: {
    lead: 'A glass dome with one job: to remind a ship full of people why they got on. It opened when the five thousandth colonist came aboard.',
    sections: [
      {
        title: 'Why it exists',
        text: [
          'It wasn’t in the first plan. When people started choosing where to sleep, far more of them asked for a window than there are windows. In [Part 2](/story/part-2) the answer was this room. If you can’t give everyone their own view, build one good view and leave the door open.',
          'So the observation deck belongs to nobody in particular. Gardeners come up here with soil on their knees. Engineers come to look at something that isn’t a gauge. The bench follows the curve of the wall, so everyone faces out and nobody has to make conversation.',
        ],
      },
      {
        title: 'The sky you see is a promise',
        text: [
          'The dome doesn’t show tonight’s sky. It shows the sky as it should look on arrival, with Kepler-452b close enough to fill a good part of the glass and the Milky Way behind it. You are standing on a launch pad on Earth looking at the end of the trip.',
          'Set into the floor is a star chart with one gold mark on it, in the constellation Cygnus, the swan. You can find that part of the sky yourself on a clear night. From the northern half of the world it is high up in summer, and its brightest stars make a large cross. The star Kepler-452 is in there too, much too faint to see without a serious telescope.',
          'In the middle of the room is an orrery, a mechanical model of the planet and its sun. The blue ball is the one we want.',
        ],
      },
      {
        title: 'Small things worth finding',
        text: [
          'Three telescopes stand around the edge on oak tripods, brass and white enamel, more beautiful than they need to be. Point one to the left of the planet and you are looking toward the centre of the galaxy.',
          'There are seven ferns, all grown from cuttings that came up from the [garden](/ship/rooms/garden). There is also a cup of tea on the bench. It is still warm. Whoever left it was here a minute ago, and the lift makes a noise when it moves, and it hasn’t moved.',
          'People who take the [observation job](/crew/observation) look after all of this. One door leads up to the bridge and the other to the library, which is the quietest walk on the ship.',
        ],
      },
    ],
  },
  lab_library: {
    lead: 'Two walls of printed books, eight oak desks and a ladder on a brass rail. The ship carries it because paper works when the power doesn’t.',
    sections: [
      {
        title: 'Why anyone would pack paper',
        text: [
          'Every kilogram on a spaceship has to earn its place, and books are heavy. The argument for them was short. A screen needs a charger, a charger needs a socket, and a new town on a new planet will spend its first winter without enough of either. A book needs daylight.',
          'So the shelves are practical before they are pretty. How to dig a well. How to set a bone. How to build an oven out of whatever is lying around. Behind those come the ones nobody needs and everybody asked for: novels, poems, a field guide to birds. There may not be any birds where we are going. Somebody packed it anyway, and it is lying open on a desk.',
        ],
      },
      {
        title: 'And one librarian',
        text: [
          'When the first passengers picked jobs in the comments, pilots, medics and gardeners signed up in groups. The library got a single librarian and a few people who only wanted to read. It became the running joke of [Part 2](/story/part-2), and the line stuck: “and one librarian”.',
          'The returns are still stacked on the desk, waiting for her. She takes her time. If you would like to help, the [library job](/crew/library) is open, and you would double the staff.',
        ],
      },
      {
        title: 'The room itself',
        text: [
          'This is the only place on board that doesn’t look like a ship. The panelling is walnut over steel. The lamps have green glass shades and a chain to pull. The carpet is there to keep footsteps quiet, and the leather chairs creak, so you can leave whenever you like but never secretly.',
          'Look for the globe near the shelves. It shows Earth, and it will be the only one for a very long way. The clock on the end wall runs on ship time, which nobody has agreed on yet.',
          'Walk down the middle between the desks, then come back along the shelves on either side. One door goes down to the med bay. The other goes up to the observation deck, for when you have read enough about stars and want to look at some.',
        ],
      },
    ],
  },
  medbay: {
    lead: 'Five beds, a red crash cart and a robot that hums. This is where the ship looks after sleepers who wake up wrong.',
    sections: [
      {
        title: 'Waking up is the hard part',
        text: [
          'Falling asleep in a pod is easy. You buckle in, the glass closes and the light fades. Coming back is slower. Your body has been cold and still for a long time and it needs an hour to remember how everything works. Most people spend that hour in their own pod. The ones who feel dizzy, sick or just very strange spend it here.',
          'The recovery beds warm up a little at a time. A drip gives you salt, sugar and water, because long sleep dries you out. A monitor beside each bed follows your heart, your breathing and the oxygen in your blood. Right now all five screens show a neat, healthy trace. That is the machine testing itself. Nobody is in the beds.',
        ],
      },
      {
        title: 'Everything in the order you need it',
        text: [
          'Medicine on a ship is a storage problem. There is no pharmacy down the road, so the cabinets hold five years of supplies, and they are sorted by how fast you would need them instead of by name. The things for a bad cut are at hand height. The things for a sore throat are on the bottom shelf.',
          'The crash cart works the same way. It holds what a team needs in the first four minutes of an emergency, top drawer first, and it is red so that nobody has to ask where it is. Even the cross on the wall stays lit all night, because people tend to come here half asleep.',
        ],
      },
      {
        title: 'MED-7 and the people',
        text: [
          'The care robot in the corner is called MED-7. It works nights, carries things, holds a tablet very steadily and hums while it does it. It can’t decide anything, and that is on purpose. The ship asked for medics in the first video because the beds, the lamps and the robot are no use without somebody who knows what they are looking at.',
          'If that sounds like you, [the med bay job](/crew/medbay) is one of the most useful on board. The sample vials on the counter are already labelled with pod numbers, one for every passenger. None of them are filled yet.',
          'To look around, walk along the beds first, then cross to the cabinets. The door on the left leads to the sleep pods on deck 4, and the one on the right to the library, which is where you get sent when you are nearly better.',
        ],
      },
    ],
  },
  corridor: {
    lead: 'A long, warm corridor with a row of beds in each wall. If you book a pod, this is what the place looks like where you will sleep.',
    sections: [
      {
        title: 'Your bed',
        text: [
          'There are twenty-four berths along this stretch of deck 4, numbered 109 to 132. Every one is made up and ready. Inside is a quilted shell, a pillow, a folded wool blanket, a set of straps and a small reading light that fades over ten minutes once you stop turning pages.',
          'You don’t lie down to get in. You step in, turn round and buckle up, and the shell tilts back at launch so the push comes through your back. By the door is a panel for temperature, light and wake-up time. The lower button calls the [med bay](/ship/rooms/medbay), which is one door away for exactly that reason.',
        ],
      },
      {
        title: 'Reading the numbers',
        text: [
          'Every pod has a plate with its number. Green means it has been checked and is waiting for its passenger. The number is the same one that is printed on your boarding pass, so if you book pod 118 you can walk down here and stand in front of it.',
          'The numbers run from the nose to the engines, so a low number is near the top of the ship and a high one is close to the heat. Your deck is printed next to it. People choose for all sorts of reasons: birthdays, football shirts, a spot by a window, or being as close as possible to something they were told to stay away from.',
          'A handful can’t be booked. [Pod 069](/pod-069) was sealed before anyone got here. Pod 067 was taken before anyone could ask, which surprised nobody.',
        ],
      },
      {
        title: 'A hundred thousand of these',
        text: [
          'It helps to see one deck, because the whole number is hard to picture. A hundred thousand people is about what the biggest football stadiums in the world can hold. The ship stacks them in rings around a tall shaft, with bridges across the middle and one glass lift that runs from the nose to the engines in fifty seconds. You can see the shaft in the videos. This deck is a single slice of it.',
          'Walk the whole length once with the lights on your left, then follow the line on the floor back. In the dark that line leads to the lift. At the far end is the [galley](/ship/rooms/galley), so the pods on that side wake up to the smell of bread.',
          'When you have seen enough, [choose a pod](/book). It’s free, it takes about two minutes, and it stays yours until launch day.',
        ],
      },
    ],
  },
  galley: {
    lead: 'Four ranges, a wall of tins and one dish that never leaves the menu. The galley feeds whoever is awake.',
    sections: [
      {
        title: 'Cooking for a crew',
        text: [
          'Most of the ship is asleep, so the galley doesn’t cook for a hundred thousand. It cooks for the people on shift, which is still a lot of dinners. One pan of dal feeds sixty. Bread goes in at four in the morning because the ovens are free and the baker likes the quiet.',
          'The long steel counters have room for eight cooks who never bump elbows. That was the plan, anyway. There is a chopping board out with tomatoes, peppers and limes on it, and one burner is on low because somebody is always making tea.',
        ],
      },
      {
        title: 'The pantry wall',
        text: [
          'The kitchen and its pantry arrived together in [Part 2](/story/part-2), after enough people had come aboard to need feeding. The pantry takes up the whole back wall: tins of tomatoes, beans and peaches, jars of spices and honey, sacks of rice, lentils and flour, and cartons of crackers, tea and salt. The back row of cartons is birthday candles. A long trip has a lot of birthdays.',
          'Each shelf has a steel lip along the front. Lift-off pulls everything toward the engines at three times its normal weight, and without the lip the whole wall would leave its shelves at once. The labels are big and plain and all different colours, so you can find the beans in low light.',
          'Fresh food comes from next door. The basket on the counter was carried over from the [garden](/ship/rooms/garden) this morning, which is the shortest supply line in space.',
        ],
      },
      {
        title: 'About the chickpeas',
        text: [
          'Today’s menu is on the screen by the counter. It changes every morning. The chickpeas do not. They keep for years, they go with everything, and somebody ordered far more of them than anyone will admit to. By the second month they were a tradition.',
          'The walk-in fridge at the end is kept at two degrees below zero. Prop the door open if you go in. It closes by itself, and the handle on the inside is the kind of thing everyone means to fix.',
          'If you like feeding people more than being thanked for it, take [the kitchen job](/crew/kitchen). The doors here lead back to the sleep pods on one side and into the garden on the other.',
        ],
      },
    ],
  },
  garden: {
    lead: 'Violet light, wet soil and rows of lettuce. Everything green on board starts in this hall, including some of the air you breathe.',
    sections: [
      {
        title: 'Why it’s pink',
        text: [
          'The first thing people ask about is the colour. Plants use red and blue light best and send most of the green back, which is why they look green to us. Lamps that skip the green save power, and red and blue together look pink to a human eye. After ten minutes in here the corridor outside seems strangely yellow.',
          'Real growers do the same thing under lamps on Earth, and astronauts have grown lettuce this way on the International Space Station. The garden is one of the parts of the ship that is closest to something that already exists. If you want the details, read [how dinner is grown in space](/science/food).',
        ],
      },
      {
        title: 'Beds and towers',
        text: [
          'The raised beds hold real soil, blended from four different farms. It took a year to agree on the mix, because every farmer was sure about their own. The beds are at waist height so nobody’s back gives out, and each has sensors that tell the water pipes when to run. A plant gets about a cup a day.',
          'The white towers work without any soil. The roots hang inside in the dark and a fine mist keeps them wet, which uses about a tenth of the water. Growers call it aeroponics. The towers are faster and the beds taste better, and you can start an argument with any [gardener](/crew/garden) by saying so in the wrong order.',
          'What’s growing: tomatoes, corn, beans and a lot of leafy greens. A tray of lettuce is ready every nine days. Ripe tomatoes go straight through the side door to the [galley](/ship/rooms/galley).',
        ],
      },
      {
        title: 'The path',
        text: [
          'A line of stepping stones runs between the beds. They were carried up from a riverbed, one for each crew member who asked, so everyone who works here has a piece of the old planet to stand on. Nobody puts names on them. People just know which one is theirs.',
          'Take the path slowly and look down as well as sideways. The small sensors on their stalks, the drip lines and this morning’s harvest crate are all things you can tap. The far door leads to the cargo hold, where the seeds for the next planet are kept cold.',
          'The first video asked for people who would grow their own food. More hands went up for this job than for flying the ship, which says something good about you all.',
        ],
      },
    ],
  },
  storage: {
    lead: 'Four aisles of strapped crates and one slow loader. This is what a new town needs on its first day, and nobody can go back for what we forgot.',
    sections: [
      {
        title: 'Packing for a place without shops',
        text: [
          'Try it as a game. You are going somewhere for good. There is no shop, no post and no neighbour to borrow from. What do you take? Most people start with food. Then water. Then they remember tools, and something to fix the tools, and it gets long quickly.',
          'Cargo hold B is the ship’s answer. Seeds are the most valuable thing in it: ten thousand varieties, sealed cold, so that a harvest that fails can be tried again with something else. Next come water, medicine and spare parts. The ship makes its own water. These crates are for the day it can’t.',
        ],
      },
      {
        title: 'The order matters',
        text: [
          'Crate A-01 was the first one loaded, so it is at the very back and will be the last one out. That sounds like a mistake until you think about landing. What you need first has to go in last. Tents, tools and stoves are by the door. The things for year two can wait behind them.',
          'Every crate has two straps, and the straps have to hold at three times normal weight. The racks are bolted to the deck for the same reason. Nobody is allowed in here during lift-off, however strong the straps are.',
          'The colours tell you what is inside without reading: seeds, water, medical, general. The medical crates move up to the [med bay](/ship/rooms/medbay) before launch. The barrels hold lubricant for the hatch gears, forty of them, because a hatch that sticks on the wrong planet is the end of the story.',
        ],
      },
      {
        title: 'Watch the loader',
        text: [
          'The machine at the end of the aisle lifts two tonnes and drives at walking pace. Its beacon turns when it is awake. Stay inside the yellow lines and it will miss you, and it always does.',
          'People who want to live on the planet, and not only travel to it, should look at the [survival academy](/crew/academy). Its students train with what is in these crates: how to put up a shelter, make a fire and get clean water before the first night.',
          'Walk one aisle down and the next one back, and read the labels as you go. One door leads up to the [garden](/ship/rooms/garden). The other leads down to the [engine bay](/ship/rooms/engine). You will hear it before you see it.',
        ],
      },
    ],
  },
  engine: {
    lead: 'A column of light, held in the air by four magnets. It powers the ship, warms the pods and feeds the engines, and it must never touch the glass.',
    sections: [
      {
        title: 'What you’re looking at',
        text: [
          'The bright column in the middle is hydrogen, so hot that it has stopped being a gas and become plasma. No material could hold it, so nothing does. Four copper coils make a magnetic field that squeezes it from all sides and keeps it hanging in the middle. Lose one coil and the field opens, the column spreads out, cools and stops by itself. It fails by going out, which is the best thing you can say about a reactor.',
          'On Earth, scientists use magnets to hold plasma too, in machines built to study fusion. Theirs are much bigger than this and much hotter. Ours has the advantage of being in a story.',
          'The glass around it is fused quartz. It stays cool enough to touch. There is a sign asking you not to, and there is a reason the sign has been replaced twice.',
        ],
      },
      {
        title: 'Keeping it calm',
        text: [
          'Two coolant loops carry the heat away. Blue pipes are cold and going in. Bare steel is hot and coming out. The useful heat goes up to keep a hundred thousand pods from freezing, and the rest goes down to the engines. That is why the pods just above this room are the warmest on board, and why some people ask for them by name.',
          'Most of the job is reading gauges. They are drawn so that a healthy needle always points to the middle third, and a person walking past can check thirty of them at a glance. A quarter turn is enough on any valve. A red one means ask first. The control desk has three seats for two people, and one of them always watches the column.',
        ],
      },
      {
        title: 'The day it switched on',
        text: [
          'In [Part 1](/story/part-1) this room was dark. The rule was simple: a thousand colonists, and the engines turn on. By [Part 2](/story/part-2) the column was lit. It hasn’t been off since.',
          'Walk the ring around the core and keep the handrail on your outside. Look up to see the service gallery, where the crew reach the upper magnets. The lights in the floor glow for as long as the reactor runs, so you can tell from the doorway that all is well.',
          'The [engineers](/crew/engineering) who work here say you stop hearing the hum after a week. They also say you wake up at once if it changes.',
        ],
      },
    ],
  },
};
