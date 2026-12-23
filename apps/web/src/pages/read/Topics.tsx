import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Article, Onward } from '../../components/Article';
import a from '../../components/Article.module.css';
import { ButtonLink } from '../../components/ui';
import { thumbUrl } from '../../compartments';
import { KEPLER_TEXT, MAKING_TEXT, POD_069_TEXT } from '../../content/pages';
import { art } from '../../lib/art';
import { useAuth } from '../../lib/auth';
import { CONTACT_EMAIL, INSTAGRAM, OPERATOR, YOUTUBE } from '../../lib/site';
import { posterSmallUrl, posterUrl } from '../../pass/theme';

const STORY = { to: '/story', name: 'The story so far', note: 'Every episode, in words', picture: art('/img/pod_shaft.webp') };
const DECK = { to: '/ship/rooms/observation', name: 'Observation deck', note: 'The view from the end of the trip', picture: thumbUrl('observation') };
const MAKING = { to: '/making', name: 'How the ship was built', note: 'Scripts, baked light and a phone that can keep up' };
const KEPLER = { to: '/kepler-452b', name: 'Kepler-452b', note: 'The real planet, and how sure we are that it exists', picture: thumbUrl('observation') };
const DOOR = { to: '/pod-069', name: 'Pod 069', note: 'Everything known about the sealed door', picture: posterSmallUrl('pod069') };

export function Pod069() {
  const { user } = useAuth();
  return (
    <>
      <Article title="Pod 069" written={POD_069_TEXT} picture={<img src={posterUrl('pod069')} alt="Pod 069: a sleep pod welded shut, lit red, with two eyes looking out" width={1200} height={1200} />}>
        {!user?.pod && (
          <div className={a.actions}>
            <ButtonLink to="/book?pod=68" variant="danger">
              Sleep beside 069
            </ButtonLink>
          </div>
        )}
      </Article>
      <Onward title="Read on" links={[STORY, { to: '/ship/rooms/corridor', name: 'Crew deck 4', note: 'What an ordinary pod looks like', picture: thumbUrl('corridor') }, KEPLER]} />
    </>
  );
}

export function Kepler() {
  return (
    <>
      <Article title="Kepler-452b, the real planet" written={KEPLER_TEXT} />
      <Onward title="Read on" links={[DECK, STORY, DOOR]} />
    </>
  );
}

export function Making() {
  return (
    <>
      <Article title="How the ship was built" written={MAKING_TEXT} picture={<img src={art('/img/cutaway.webp')} alt="The ship cut open: rows of sleep pods with nine rooms between them" width={982} height={1471} />} />
      <Onward title="Read on" links={[{ to: '/specs', name: 'The ship', note: 'From the glass nose to five engines' }, STORY, KEPLER]} />
    </>
  );
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);
const Email = () => (CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <Out href={INSTAGRAM}>@storiesbykyro on Instagram</Out>);

export function About() {
  return (
    <>
      <Article
        title="About this site"
        written={{
          lead: 'ARK-100K is the home of an animated story about a spaceship that can’t leave until a hundred thousand people are on board.',
          sections: [
            {
              title: 'What it is',
              text: [
                'The story is told in short videos by @storiesbykyro. Viewers decide where they would sleep and what they would do on the ship, and their answers shape the next episode. This website is the ship itself. You can walk around it, visit nine rooms, book a bed with a number on it and get a boarding pass with your name.',
                'The ship is fictional and the passengers are real people. The count on this site only includes those who booked a pod here and confirmed their email. The planet we are heading for is a [real discovery](/kepler-452b), and we try to keep the science and the story apart so you always know which one you are reading.',
              ],
            },
            {
              title: 'What it isn’t',
              text: [
                'It isn’t a shop. A pod costs nothing, it can’t be sold, and there is no paid version with a better window. It isn’t a real space programme either, in case anybody’s parents are wondering.',
              ],
            },
            {
              title: 'How we treat our passengers',
              text: [
                'Many people who watch the videos are young, so the site asks for as little as possible. Names are hidden until you choose to show yours, and under-18s stay hidden always. You can download or delete everything we hold about you from your own page. The [privacy page](/privacy) has the full list in plain words.',
              ],
            },
          ],
        }}
      >
        <h2>Who makes it</h2>
        <p>
          The site is run by {OPERATOR}. The videos are on <Out href={YOUTUBE}>YouTube</Out> and <Out href={INSTAGRAM}>Instagram</Out>. If you want to know how a spaceship gets into a web browser, read <Link to="/making">how the ship was built</Link>. For everything else there is the <Link to="/contact">contact page</Link>.
        </p>
      </Article>
      <Onward title="Good places to start" links={[STORY, DECK, MAKING, DOOR]} />
    </>
  );
}

export function Contact() {
  return (
    <>
      <Article title="Contact" written={{ lead: 'A person reads these. Pick the right place and you’ll get an answer sooner.', sections: [] }}>
        <h2>By email</h2>
        <p>
          Write to <Email />.
        </p>
        <ul>
          <li>Your account: you can’t log in, a code never arrives, or something on your boarding pass is wrong. Tell us your username. Never send us your password or a code.</li>
          <li>Your data: you want a copy, a correction or everything deleted. You can do most of this yourself on your pod page. If you write instead, we answer within 30 days.</li>
          <li>A child’s account: a parent can ask us to delete it.</li>
          <li>A username that is rude or pretends to be someone else. Send the pod number.</li>
          <li>Something broken: say which page, which phone or browser, and what you saw.</li>
          <li>Schools, press and sponsors.</li>
        </ul>
        <h2>On social media</h2>
        <p>
          Ideas for the story belong in the comments, where everybody can see them and the next episode can use them. You’ll find us on <Out href={INSTAGRAM}>Instagram</Out> and <Out href={YOUTUBE}>YouTube</Out>. Please don’t post your email address or anything private there.
        </p>
        <h2>Before you write</h2>
        <p>If your code hasn’t come, look in spam first and check the spelling of your address. A pod can’t be changed once it’s booked, so we can’t move you to another one, even if you ask very nicely.</p>
      </Article>
      <Onward title="Maybe it’s answered here" links={[{ to: '/privacy', name: 'Privacy', note: 'What we store, why, and for how long' }, { to: '/terms', name: 'Terms', note: 'The rules of the ship' }, { to: '/about', name: 'About', note: 'What this site is' }]} />
    </>
  );
}
