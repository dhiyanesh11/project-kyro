import { useParams } from 'react-router-dom';
import { compartment, thumbUrl } from '../../compartments';
import { Article, Onward } from '../../components/Article';
import { TOPICS } from '../../content/science';
import { TOPIC_TEXT } from '../../content/scienceText';
import { NotFound } from '../Legal';

export const SCIENCE_LINKS = TOPICS.map((t) => ({ to: `/science/${t.slug}`, name: t.title, note: t.summary, picture: thumbUrl(t.room) }));
const KEPLER = { to: '/kepler-452b', name: 'Kepler-452b, the real planet', note: 'How it was found, and why some astronomers aren’t sure it exists', picture: thumbUrl('observation') };

/** /science: what is real and what isn't. */
export function ScienceIndex() {
  return (
    <>
      <Article
        title="The real science"
        written={{
          lead: 'The ARK-100K is made up. The problems it would have aren’t. These pages take one question each, say what people really know about it, and tell you which parts the story invented.',
          sections: [
            {
              title: 'How these pages work',
              text: [
                'The videos are short and they’re meant to be fun, so they skip the difficult questions. Could you really sleep that long? What do they eat? Why isn’t everybody floating? We looked up the answers, and some of them turned out to be better than the things we’d made up.',
                'Every page ends with a list of links to where the facts come from: research papers, space agencies, or the people who did the work. When a number is our own sum, the page says so. Anything that belongs to the story is under the heading “What we made up”, so nobody has to quote a cartoon spaceship in a school report by accident.',
                'Research moves on and we make mistakes. If something here is wrong or out of date, [tell us](/contact) and we’ll correct it.',
              ],
            },
          ],
        }}
      />
      <Onward title="Pick a question" links={[...SCIENCE_LINKS, KEPLER]} />
    </>
  );
}

/** One page per question: /science/:slug. */
export default function Science() {
  const { slug } = useParams();
  const at = TOPICS.findIndex((t) => t.slug === slug);
  const topic = TOPICS[at];
  const text = topic && TOPIC_TEXT[topic.slug];
  if (!topic || !text) return <NotFound />;
  const room = compartment(topic.room);
  const next = [1, 2].map((n) => SCIENCE_LINKS[(at + n) % SCIENCE_LINKS.length]!);
  return (
    <>
      <Article title={topic.title} written={text} />
      <Onward title="Read on" links={[...next, KEPLER, ...(room ? [{ to: `/ship/rooms/${room.slug}`, name: room.title, note: room.subtitle, picture: thumbUrl(room.slug) }] : [])]} />
    </>
  );
}
