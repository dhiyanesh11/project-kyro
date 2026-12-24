import { useParams } from 'react-router-dom';
import { Article, Onward, Sections } from '../../components/Article';
import a from '../../components/Article.module.css';
import { ButtonLink } from '../../components/ui';
import { type Episode, EPISODES } from '../../content/episodes';
import { STORY_RULES } from '../../content/overview';
import { EPISODE_TEXT } from '../../content/story';
import { art } from '../../lib/art';
import { YOUTUBE } from '../../lib/site';
import { posterSmallUrl } from '../../pass/theme';
import { NotFound } from '../Legal';
import s from './Story.module.css';

const pictureOf = (e: Episode) => art(`/img/${e.picture}.webp`);
const links = EPISODES.map((e) => ({ to: `/story/${e.slug}`, name: e.title, note: e.summary, picture: pictureOf(e) }));
const EXTRA = [
  { to: '/pod-069', name: 'Pod 069', note: 'Everything known about the sealed door', picture: posterSmallUrl('pod069') },
  { to: '/science', name: 'The real science', note: 'What could work, what couldn’t, and what we made up', picture: art('/ship/rooms/thumb/garden.webp') },
  { to: '/kepler-452b', name: 'Kepler-452b', note: 'The real planet, and how sure we are that it exists', picture: art('/ship/rooms/thumb/observation.webp') },
];

/** /story: the story so far, one entry per video. */
export function StoryIndex() {
  return (
    <>
      <Article
        title="The story so far"
        ad="end"
        written={{
          lead: 'The ARK-100K is told in short animated videos. Each one is a day on the ship. Here they are in words, for when you want to read instead of watch.',
          sections: [
            {
              title: 'How it works',
              text: [
                'A colony ship needs a hundred thousand passengers before it can leave for another planet. The people who watch are the passengers. They choose where to sleep and what to do on board, and what they write in the comments ends up in the next episode.',
                'So far that has given the ship an observation deck, a kitchen, a survival academy and exactly one librarian. It has also told us how many people would like to sleep next to a door that somebody welded shut.',
                'There are two parts so far. A new page is added here with each new episode.',
              ],
            },
          ],
        }}
      >
        <ol className={s.episodes}>
          {EPISODES.map((e) => (
            <li key={e.slug}>
              <span>Day {e.day}</span>
              <h2>{e.title}</h2>
              <p>{e.summary}</p>
              <ButtonLink to={`/story/${e.slug}`} variant="ghost">
                Read part {e.day}
              </ButtonLink>
            </li>
          ))}
        </ol>
        <Sections of={[STORY_RULES]} />
      </Article>
      <Onward title="Behind the story" links={[...EXTRA, { to: '/making', name: 'How the ship was built', note: 'Scripts, baked light and a phone that can keep up' }]} />
    </>
  );
}

/** One page per episode: /story/:slug. */
export default function Story() {
  const { slug } = useParams();
  const e = EPISODES.find((x) => x.slug === slug);
  const text = e && EPISODE_TEXT[e.slug];
  if (!e || !text) return <NotFound />;
  return (
    <>
      <Article title={e.title} written={text} ad="end" picture={<img src={pictureOf(e)} alt={`A scene from part ${e.day} of the ARK-100K story`} width={720} height={1280} />}>
        <div className={a.actions}>
          <a href={e.youtube ? `https://www.youtube.com/shorts/${e.youtube}` : YOUTUBE} target="_blank" rel="noopener noreferrer">
            Watch it on YouTube
          </a>
        </div>
      </Article>
      <Onward title="Read on" links={[...links.filter((l) => l.to !== `/story/${e.slug}`), ...EXTRA]} />
    </>
  );
}
