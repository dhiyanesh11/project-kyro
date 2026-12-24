import type { Written } from './types';

/**
 * Real facts only, each one traceable to a link in the last section. Sums we did ourselves say so.
 * What the story made up goes under its own heading.
 */
export const TOPIC_TEXT: Record<string, Written> = {
  sleep: {
    lead: 'Every passenger on the ARK-100K gets a sleep pod. Nobody has ever slept through a real space trip, but bears do something close to it every winter, and a few scientists are trying to learn the trick.',
    sections: [
      {
        title: 'Why anyone wants to try',
        text: [
          'A person who is awake on a spacecraft needs about 0.84 kilograms of oxygen a day, plus food, plus water, plus room to move around without going mad. On a trip of several years, that becomes most of the cargo.',
          'The European Space Agency has looked at what would change if a crew on the way to Mars could be put into a kind of hibernation. If their bodies ran at a quarter of the normal speed, the spacecraft could be about a third smaller. The word for this slowed-down state is torpor.',
        ],
      },
      {
        title: 'What bears can do',
        text: [
          'In 2011 a team in Alaska published what happened when they moved black bears into artificial dens and measured them all winter. The bears’ bodies slowed to 25 percent of their normal resting rate. Their hearts went from 55 beats a minute to as few as nine.',
          'The surprise was the temperature. Everyone expected a slow body to be a cold one, and the bears only cooled to between 30 and 36 degrees. Something other than cold was holding them back, and it kept working for up to three weeks after they woke up and walked out.',
          'They also stay strong. Bears tested in Colorado lost 29 percent of their muscle strength over 110 days without food or exercise. People kept in bed for a similar time lose about twice as much.',
        ],
      },
      {
        title: 'What people have managed so far',
        text: [
          'Hospitals have cooled patients on purpose since the 1980s, to protect them during long operations. That isn’t hibernation. A human body fights the cold, so doctors have to hold it down with drugs.',
          'A more direct test was published in 2024. Twenty-six healthy volunteers took a sedative and lay on a cooling pad. At the strongest point their bodies used roughly 13 to 22 percent less energy, and they cooled by about half a degree. The effect lasted a few hours at most.',
          'So a bear can switch off three quarters of its engine for a whole winter. A person, with help, has switched off about a fifth for an afternoon. The same researchers wrote that nobody knows yet what weeks of it would do to a human body or mind.',
        ],
      },
      {
        title: 'What a long sleep doesn’t fix',
        text: [
          'Slower isn’t stopped. A body that runs at a quarter of its normal speed still needs food, only less of it. Over a thousand years it would eat its way through 250 years of meals.',
          'We don’t know if you would age more slowly either. And the trip to the planet in our story would take [far longer than a thousand years](/science/distance) at any speed we know how to reach. Hibernation might help people get to Mars. It doesn’t get anybody to another star.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'The pods. On the ARK you lie down, the lid closes and you wake up at the other end the same age as before. No real machine can do that, and none is being built.',
          'We kept one honest detail. In the [med bay](/ship/rooms/medbay) there are beds for people who wake up badly, because the real research says that waking up is a job of its own. If you’d like that job, the [medics](/crew/medbay) are always short of people.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[Hibernation in black bears](https://pubmed.ncbi.nlm.nih.gov/21330544/), Science, 2011, and [the study of bear muscles](https://experts.umn.edu/en/publications/hibernating-bears-conserve-muscle-strength-and-maintain-fatigue-r/) from Colorado.',
          '[The 2024 experiment with volunteers](https://pmc.ncbi.nlm.nih.gov/articles/PMC11346546), and [the researchers’ plan for longer tests](https://www.frontiersin.org/journals/space-technologies/articles/10.3389/frspt.2024.1457487/full).',
          '[The European Space Agency on hibernation](https://www.esa.int/ESA_Multimedia/Videos/2022/12/Hibernation._We_research._You_benefit) for trips to Mars. The oxygen figure is from [a NASA paper on life support](https://ntrs.nasa.gov/api/citations/20190027610/downloads/20190027610.pdf). The sum with the meals is ours.',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
  distance: {
    lead: 'Kepler-452b is about 1,800 light-years away. That number is too big to feel, so here it is as travel time, starting with things that have really flown.',
    sections: [
      {
        title: 'The farthest we have ever been',
        text: [
          'Voyager 1 left Earth in 1977. On 18 November 2026 it became the first thing built by people to reach a distance of one light-day: light, or a radio message, now needs 24 hours to get there. It took the spacecraft 49 years.',
          'Our planet is 1,800 light-years away, which is about 657,000 light-days. Voyager isn’t going there, but if it were, it would arrive in about 32 million years.',
        ],
      },
      {
        title: 'Four ways to go',
        text: ['These are our own sums, for 1,800 light-years in a straight line. The first two spacecraft exist. The third was only ever a design on paper. The fourth breaks no law of physics and is still out of reach.'],
        table: {
          head: ['Ship', 'Speed', 'Arrives after'],
          rows: [
            ['Voyager 1', '61,000 km/h', '32 million years'],
            ['Parker Solar Probe at its fastest', '692,000 km/h', '2.8 million years'],
            ['Daedalus, a design from the 1970s', '12 percent of light speed', '15,000 years'],
            ['A ship that never stops accelerating', 'almost light speed', '1,802 years on Earth, 15 on board'],
          ],
        },
      },
      {
        title: 'The record holder is cheating a little',
        text: [
          'The Parker Solar Probe reached 692,000 kilometres an hour on 24 December 2024, faster than anything else people have made. It managed that by falling toward the sun. The sun did most of the work, and it would want the speed back if the probe tried to leave.',
          'Even that record is only 0.06 percent of the speed of light.',
        ],
      },
      {
        title: 'The ship they designed in the pub',
        text: [
          'Between 1973 and 1978 a group from the British Interplanetary Society, by one account mostly meeting in pubs, worked out how to build a probe that could reach another star within a human lifetime. They called it Daedalus. It would have weighed about 50,000 tonnes and run on small nuclear fusion explosions.',
          'On paper it reached 12 percent of the speed of light. It had nobody on board and no brakes. After fifty years it would have shot past its star and kept going.',
        ],
      },
      {
        title: 'The strange one',
        text: [
          'Imagine a ship that never switches its engine off. It speeds up all the way to the middle of the trip, at a rate that feels like normal weight, then turns round and slows down for the second half. After about a year it is moving at nearly the speed of light, and time on board starts to run slowly compared with home.',
          'For 1,800 light-years the people inside would live through less than fifteen years. On Earth 1,802 years would go by. You could do the trip awake and still have most of your life in front of you, and everyone you ever knew would be ancient history.',
          'The trouble is fuel. Even a perfect engine that turned all of its fuel into light would need around three and a half million kilograms of it for every kilogram that arrives. And at that speed, a stray atom of hydrogen hits the front of the ship like radiation.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'The ARK’s engines. We know that there are [five of them](/specs), that they are warm to sleep near, and that they came on when a thousand people were aboard. How they cross 1,800 light-years is a question the story hasn’t answered, and after reading this page you know why the crew looks nervous when somebody asks.',
          'Every version has one thing in common. Whoever leaves for Kepler-452b says goodbye to the Earth they know for good. The [library](/ship/rooms/lab_library) is on board for that reason.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[NASA on Voyager 1 and its light-day](https://nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth), and [NASA on the Parker Solar Probe’s record](https://science.nasa.gov/missions/parker-solar-probe/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/).',
          '[A paper from the group that wants to redesign Daedalus](https://ar5iv.labs.arxiv.org/html/1005.3833), and [the story with the pubs](https://www.goodreads.com/author_blog_posts/3924097-the-british-interplanetary-society-at-80-years-part-ii), told by an editor of the society’s journal.',
          'The formulas for the ship that keeps accelerating are explained in [The Relativistic Rocket](https://math.ucr.edu/home/baez/physics/Relativity/SR/Rocket/rocket.html). The distance to the planet, and why older pages say 1,400 light-years, is on [our page about Kepler-452b](/kepler-452b).',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
  gravity: {
    lead: 'In films people simply walk around on spaceships. In real ones they float, and the longer they float, the weaker they get. There are two known ways to give a crew some weight.',
    sections: [
      {
        title: 'What floating does to you',
        text: [
          'Your skeleton is alive, and it only keeps the bone it needs. Without weight on them, the bones that normally carry you lose about one percent of their density every month if nothing is done about it, according to NASA. Muscles shrink as well, because nothing asks them to hold you up.',
          'That’s why astronauts on the space station exercise for about two hours every day. It helps a lot, and it isn’t a complete cure. Six months of this is a problem that doctors can manage. Nobody has tried ten years.',
        ],
      },
      {
        title: 'The first way: push',
        text: [
          'If a ship keeps speeding up, the floor pushes against your feet, and that feels exactly like weight. No test you could do inside a closed room would tell you the difference.',
          'A ship like that is laid out like a tower, with the engines at the bottom, the nose at the top, and “down” always toward the engines. The ARK-100K is built this way. The lift runs from the nose to the engines, and the pods are stacked in rings around it.',
          'The weight is only there while the engines are on, though, and keeping them on for years takes [an absurd amount of fuel](/science/distance).',
        ],
      },
      {
        title: 'The second way: spin',
        text: [
          'Swing a bucket of water round fast enough and the water stays in. A spinning ship does the same to you. You stand on the inside of the outer wall, with your head toward the middle.',
          'The smaller the ship, the faster it has to turn, and fast turning makes people sick. When you move your head inside something that rotates, the balance organs in your ears report a movement that your eyes can’t see. The table shows how wide a ship has to be for normal Earth weight. The width is twice the distance from the middle to your feet.',
        ],
        table: {
          head: ['Turns per minute', 'Width of the ship', 'How people cope'],
          rows: [
            ['1', '1,790 metres', 'Easily'],
            ['2', '450 metres', 'Should be fine for nearly everyone'],
            ['4', '112 metres', 'Fine for people who live there. Visitors need a few hours, up to a day'],
            ['6', '50 metres', 'Probably fine for people who live there. Visitors may need training or several days'],
          ],
        },
      },
      {
        title: 'Daily life in a spinning house',
        text: [
          'At two turns a minute the floor of that 450-metre ship moves at about 170 kilometres an hour. You wouldn’t notice, because everything around you moves with it.',
          'You would notice small things. A ball you drop lands slightly to one side of your foot. Climb a ladder toward the middle and you get lighter with each step, until at the centre you float. A basketball team would need new instincts, and somebody would invent a better sport within a week.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'Nothing yet. The ARK is still standing on its launch pad, so for now Earth does the job for free. At lift-off everyone on board will weigh about three times as much as usual, which is why the desks on the [bridge](/ship/rooms/bridge) are bolted down and why the shelves in the [library](/ship/rooms/lab_library) have a lip along the front.',
          'What happens once the engines stop is a question for a later episode. The gardeners would like to know too, because [soil that floats](/science/food) isn’t much of a garden.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[NASA on bone and muscle loss](https://www.nasa.gov/missions/station/iss-research/counteracting-bone-and-muscle-loss-in-microgravity/), and what astronauts do against it.',
          '[Space Settlement Population Rotation Tolerance](https://nss.org/wp-content/uploads/NSS-JOURNAL-Space-Settlement-Population-Rotation-Tolerance.pdf) by Al Globus and Theodore Hall, 2017. The sizes in the table and the notes on how people cope are based on it, rounded and turned from radius into width. The speed of the floor is our own sum.',
          'If you want to try other numbers, Theodore Hall also made [SpinCalc](https://www.artificial-gravity.com/sw/SpinCalc/), a free calculator.',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
  food: {
    lead: 'People have been growing salad in space for years. It works, it tastes good, and it’s still a very long way from feeding a town.',
    sections: [
      {
        title: 'A garden the size of a suitcase',
        text: [
          'The space station has a small vegetable garden called Veggie. It’s about as big as a carry-on suitcase and holds six plants, each growing in its own little pillow of clay and fertiliser. So far it has produced lettuce, Chinese cabbage, mustard greens and kale, as well as zinnias, which nobody ate.',
          'NASA first let its astronauts eat the harvest on 10 August 2015. It was red romaine lettuce, grown for 33 days and wiped with a disinfecting cloth before anyone was allowed to bite. Russian crews had tasted their own greens years earlier.',
        ],
      },
      {
        title: 'Why the light is pink',
        text: [
          'Leaves look green because they throw most of the green light back. The red and the blue are what they use. So a lamp for plants can save power by sending mainly those two colours, and together they look pink or violet.',
          'That’s the reason for the violet glow in the [ship’s garden](/ship/rooms/garden), and in many indoor farms on Earth.',
        ],
      },
      {
        title: 'Water that won’t fall',
        text: [
          'On Earth you pour water on a pot and it sinks past the roots. In orbit it clings to whatever it touches. Too much forms a skin around the roots and the plant drowns, and too little leaves half of them dry. The astronauts have often ended up feeding each pillow by hand, with a syringe.',
          'Nobody has bees up there either. When the station grew chile peppers, astronaut Megan McArthur pollinated the flowers by hand. Those peppers took 137 days, the longest plant experiment in space at the time, and the crew ate them in October 2021.',
        ],
      },
      {
        title: 'How much garden does a person need?',
        text: [
          'In 2019 the astrophysicist Frédéric Marin and his colleagues worked this out for a ship with 500 people on a balanced diet that includes meat. With plants growing in mist and normal farming for the animals, they needed 0.45 square kilometres of farmland. That’s 900 square metres for each person, a bit more than two basketball courts.',
          'Now try it with a hundred thousand people who are all awake and hungry. It comes to 90 square kilometres, more than twelve thousand football pitches, inside a spaceship.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'The ARK’s garden is one hall with tomatoes, corn, beans and lettuce. By the sums above it could never feed everybody, and in the story it doesn’t have to. The passengers are asleep, and [sleepers don’t eat](/science/sleep), at least not in our version. The [gardeners](/crew/garden) grow food for the few who are awake.',
          'The rest comes out of the [pantry](/ship/rooms/galley). On the first morning at the new planet, a hundred thousand people will wake up and want breakfast, and we recommend not being the cook that day.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[NASA on growing plants in space](https://www.nasa.gov/content/growing-plants-in-space) and [on being a space farmer](https://www.nasa.gov/humans-in-space/so-you-want-to-be-a-space-farmer/), with the syringes and the peppers.',
          '[Scientific American on the first bite](https://www.scientificamerican.com/article/astronauts-take-first-bites-of-lettuce-grown-in-space/), August 2015, and [NPR on how long it took to grow](https://www.npr.org/sections/thesalt/2015/08/10/431343624/this-salad-is-outta-this-world-astronauts-eat-greens-grown-in-space).',
          '[The study with the farmland](https://arxiv.org/abs/1901.09542) by Marin and colleagues. The step from 500 people to a hundred thousand is our own sum, with a football pitch of 105 by 68 metres.',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
  'air-and-water': {
    lead: 'There’s no window to open and no tap to turn on. Everything a crew breathes and drinks has to be used again, and the small losses decide how long they can stay away.',
    sections: [
      {
        title: 'What one person uses',
        text: ['These are NASA’s planning figures for one person and one day on a spacecraft. The last column is our sum for a full ship, if everyone were awake.'],
        table: {
          head: ['Every day', 'One person', '100,000 people'],
          rows: [
            ['Oxygen', '0.84 kg', '84 tonnes'],
            ['Food, without the water in it', '0.62 kg', '62 tonnes'],
            ['Water for drinking, cooking and washing', 'about 3.8 litres', '380 tonnes'],
          ],
        },
      },
      {
        title: 'Yesterday’s coffee is tomorrow’s coffee',
        text: [
          'Astronauts like to say this about the space station, and it’s true. Machines collect the moisture from everyone’s breath and sweat. Others distil the urine. What’s left over, a salty sludge, goes through one more step that blows warm, dry air across it to pull out the last water. Then everything is filtered, cleaned and tested, and it ends up in the drinks.',
          'With that last step the station reached a goal NASA had been working toward for years, announced in June 2023: 98 percent of the water comes back. Before, it was 93 or 94.',
        ],
      },
      {
        title: 'Why the last two percent matter',
        text: [
          'Losing two percent sounds like nothing. On a ship with a hundred thousand people awake, it would be about 7.6 tonnes of water a day. In a year that’s a little more than an Olympic swimming pool, and there is nowhere to buy another one.',
          'The station gets cargo ships. A ship between the stars has only what it left with. So for a long trip, engineers care less about how much water you carry than about how much of it you lose each time it goes round.',
        ],
      },
      {
        title: 'Making air',
        text: [
          'Most of the station’s oxygen comes from water. Electricity splits it into oxygen, which people breathe, and hydrogen. A second machine catches the carbon dioxide that people breathe out. Part of that can be combined with the hydrogen to make water again, which goes back to the start. The leftover gas, methane, is thrown away into space, so this loop leaks as well.',
        ],
      },
      {
        title: 'The glass house that ran out of breath',
        text: [
          'On 26 September 1991 four men and four women were locked into a huge greenhouse in Arizona called Biosphere 2. Inside were a small rainforest, a tiny ocean and a farm. The plan was to stay for two years with nothing coming in from outside, not even air.',
          'Within sixteen months the oxygen had dropped from about 21 percent to about 14, which is like living high up a mountain. People were exhausted. In January 1993 oxygen had to be pumped in.',
          'It took a small team of scientists to find the culprits. The farm soil was so rich that its microbes used up oxygen faster than the plants could make it. That should have left a lot of carbon dioxide in the air, and it hadn’t, because the concrete walls were quietly soaking it up. Nobody had put the walls on the list of things that breathe.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'On the ARK the ship itself keeps the books. It counts every litre and every heartbeat, and it has never been wrong. That’s why it was so strange when the [count of living people](/pod-069) came out one too high.',
          'Real engineers would like a computer that good. They’d also want to know what the walls are made of. The [crew deck](/ship/rooms/corridor) is mostly steel, which doesn’t breathe, as far as anyone knows.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[NASA on the 98 percent](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station), with each step explained, and [NASA’s overview of life support](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss) on the station.',
          'Oxygen and food for each person are from [a NASA paper](https://ntrs.nasa.gov/api/citations/20190027610/downloads/20190027610.pdf). For the water we used the gallon a day that NASA gives for the station.',
          '[Oxygen loss in Biosphere 2](https://doi.org/10.1029/94eo00285), Eos, 1994, and [a short history of the experiment](https://www.earthmagazine.org/article/benchmarks-september-26-1991-crew-sealed-inside-biosphere-2/) from Earth magazine.',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
  'how-many-people': {
    lead: 'The ARK-100K wants a hundred thousand passengers. Scientists have asked how many people a new colony really needs, and their answers are so far apart that it’s worth finding out why.',
    sections: [
      {
        title: 'The small answer: 98',
        text: [
          'In 2018 the astrophysicist Frédéric Marin and his colleague Camille Beluffi used a computer program called Heritage. It invents a crew, lets them grow old and have children, and follows the family tree for thousands of years, with epidemics and accidents along the way. They tried it on a trip of 6,300 years to the nearest star with a suitable planet, and repeated the trip a hundred times.',
          'With 98 people at the start, every one of the hundred voyages arrived with a healthy population. With 50, and a strict ban on having children with relatives, about half the crews died out.',
          'There is a condition. In the simulation, people follow rules about who may have children, with whom and when. For six thousand years, nobody falls in love with the wrong person.',
        ],
      },
      {
        title: 'The big answer: 40,000',
        text: [
          'Cameron Smith, an anthropologist, had looked at the question in 2014 for a much shorter trip of about 150 years, or five generations. His result was between 14,000 and 44,000 people, and 40,000 if you want to be safe.',
          'Smith studies how real groups of people live. He assumed that at least one terrible thing would happen on the way, such as a disease that kills a large part of the crew, and asked how many you need so that the survivors can still carry on. He also pointed out that very few wild animals with a backbone manage for long with fewer than about 5,000 to 7,000 of their kind.',
        ],
      },
      {
        title: 'Why both can be right',
        text: [
          'They start from different people. Marin’s crew does what the plan says, so a small group is enough. Smith’s crew behaves the way real groups have behaved in the past. When a reporter asked him about 98, he said that a genetic minimum “doesn’t deal with real-world concerns”.',
        ],
        table: {
          head: ['', 'Marin and Beluffi', 'Smith'],
          rows: [
            ['People at the start', '98', '14,000 to 44,000'],
            ['Length of the trip', '6,300 years', 'about 150 years'],
            ['Based on', 'a simulated crew that follows strict rules', 'how real populations grow and shrink'],
          ],
        },
      },
      {
        title: 'Genes aren’t the only thing you run out of',
        text: [
          'Both studies are mostly about family trees. A town needs more than healthy children. It needs a dentist, and someone to train the next dentist, and someone who can fix the drill. With 98 people everybody has five jobs, and if the only surgeon needs surgery you have a problem that no rule about marriage can solve.',
          'There’s no agreed number for this. Think about where you live and how many people had to do their jobs this week so that you had light, water and lunch. Most of us couldn’t name a tenth of them.',
        ],
      },
      {
        title: 'What we made up',
        text: [
          'A hundred thousand is a story number. We picked it because it’s round and slightly ridiculous. It happens to be more than twice Smith’s highest figure, so the ARK is on the safe side.',
          'There is one real advantage to the way our ship works. On most imagined starships, whole generations are born and die on the way, and the family tree gets narrower. Our passengers [sleep](/science/sleep). The people who arrive are the same ones who left, and the counting only starts when the doors open.',
          'What they’ll need on that first day is packed in [cargo hold B](/ship/rooms/storage). Who they’ll need is up to you: there are [eight jobs](/crew), and dentists are welcome in all of them.',
        ],
      },
      {
        title: 'Where this comes from',
        text: [
          '[Computing the minimal crew](https://www.arxiv.org/abs/1806.03856) by Marin and Beluffi, 2018.',
          '[Estimation of a genetically viable population](https://ui.adsabs.harvard.edu/abs/2014AcAau..97...16S/abstract) by Cameron Smith, 2014, and [an interview with him](https://www.space.com/26603-interstellar-starship-colony-population-size.html) that is easier to read.',
          '[NBC News](https://www.nbcnews.com/mach/science/how-many-humans-would-it-take-keep-our-species-alive-ncna900151) put the two numbers side by side and talked to both scientists.',
          'We checked these on 24 December 2026.',
        ],
      },
    ],
  },
};
