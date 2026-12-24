export interface Topic {
  slug: string;
  title: string;
  summary: string;
  /** Room whose picture fits, and a page that carries on from here. */
  room: string;
}

/** The real science behind the ship. For a new page: add it here, and its text in scienceText.ts. */
export const TOPICS: readonly Topic[] = [
  { slug: 'sleep', title: 'Can people sleep through a space trip?', summary: 'What bears can do, what volunteers in a lab have managed, and how far that is from a sleep pod.', room: 'medbay' },
  { slug: 'distance', title: 'How long would the trip really take?', summary: 'The fastest things people have built, timed over 1,800 light-years.', room: 'bridge' },
  { slug: 'gravity', title: 'Where is down on a spaceship?', summary: 'Why floating is bad for your bones, and how big a spinning ship has to be.', room: 'engine' },
  { slug: 'food', title: 'How do you grow dinner in space?', summary: 'Pink light, water that won’t fall, and how much garden one person needs.', room: 'garden' },
  { slug: 'air-and-water', title: 'How do you keep air and water going for years?', summary: 'The space station reuses 98 percent of its water. A glass house in Arizona shows what can still go wrong.', room: 'corridor' },
  { slug: 'how-many-people', title: 'How many people does a new world need?', summary: 'One study says 98. Another says 40,000. They are both right about something.', room: 'storage' },
];
