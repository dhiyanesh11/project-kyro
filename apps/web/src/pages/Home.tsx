import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { formatPod } from '@ark/shared';
import { Onward } from '../components/Article';
import { AdSlot, hasAd } from '../components/AdSlot';
import { Cutaway } from '../components/Cutaway';
import { JobGrid } from '../components/ShipInfo';
import { WhenNear } from '../components/WhenNear';
import { ButtonLink } from '../components/ui';
import { EPISODES } from '../content/episodes';
import { TOPICS } from '../content/science';
import { thumbUrl } from '../compartments';
import { art } from '../lib/art';
import { useAuth } from '../lib/auth';
import { useShipStatus } from '../lib/useShipStatus';
import { posterUrl } from '../pass/theme';
import s from './Home.module.css';

const SamplePass = lazy(() => import('../pass/SamplePass'));

export default function Home() {
  const status = useShipStatus();
  const { user } = useAuth();

  return (
    <>
      <section className={`${s.hero} ${hasAd('first') ? s.heroAd : ''}`}>
        <picture>
          <source media="(max-width: 640px)" srcSet={art('/ship/hero_tall.webp')} />
          <img className={s.heroArt} src={art('/ship/hero.webp')} alt="The ARK-100K on its launch pad at night" width={1920} height={1080} fetchPriority="high" />
        </picture>
        <div className={`container ${s.heroInner}`}>
          <h1>Your bed on the ARK-100K</h1>
          <p className={s.lead}>Book a sleep pod on a colony ship. When it’s ready to go, it leaves for Kepler-452b.</p>
          <div className={s.ctas}>
            <ButtonLink to={user?.pod ? '/me' : '/book'}>{user?.pod ? 'My boarding pass' : 'Book your pod'}</ButtonLink>
            <ButtonLink to="/ship" variant="cyan">
              Visit the ship
            </ButtonLink>
          </div>
        </div>
      </section>

      <AdSlot place="first" />

      <section className="section container">
        <h2>Look inside before you book</h2>
        <p>Nine rooms, from the bridge in the nose down to the engines. Pick one and step inside.</p>
        <Cutaway />
      </section>

      <AdSlot place="home" />

      <section className={s.band}>
        <div className={`container ${s.booking}`}>
          <div>
            <h2>Book a pod, get your boarding pass</h2>
            <ol className={s.steps}>
              <li>
                <strong>Pick a pod</strong>
                <span>Type any number from 1 to 100,000, or let us choose. We hold it for ten minutes.</span>
              </li>
              <li>
                <strong>Pick a job</strong>
                <span>Fly the ship, grow the food, guard the library. Eight to choose from.</span>
              </li>
              <li>
                <strong>Confirm your email</strong>
                <span>Type the code we send you and your pass prints, ready for your story.</span>
              </li>
            </ol>
            {!user?.pod && <ButtonLink to="/book">Book your pod</ButtonLink>}
            {status && status.recent.length > 0 && (
              <p className={s.recent}>
                Just boarded:{' '}
                {status.recent.slice(0, 4).map((r, i) => (
                  <span key={r.pod}>
                    {i > 0 && ', '}
                    pod <b>{formatPod(r.pod)}</b>
                    {r.name && ` (@${r.name})`}
                  </span>
                ))}
              </p>
            )}
          </div>
          <WhenNear className={s.sample}>
            <Suspense fallback={null}>
              <SamplePass />
            </Suspense>
          </WhenNear>
        </div>
      </section>

      <section className={`section container ${s.story}`}>
        <div>
          <h2>It started with an empty ship</h2>
          <p>A colony ship stands on the pad with a hundred thousand beds and nobody in them. It’s meant to carry people to another planet, and it refuses to leave until it’s full. That was the first video. It ended with a question: where do you want to sleep?</p>
          <p>Hundreds of people answered. They asked for windows, for warm pods near the engines, for lucky numbers. They offered to fly the ship, grow the food and look after the sick. One person offered to run the library. In the next video, all of it had happened.</p>
          <p>
            That’s how the story works. You watch, you choose, and the ship changes. The planet it’s heading for is called <Link to="/kepler-452b">Kepler-452b</Link>, and it’s a real discovery, although not every astronomer is sure about it. The ship is made up, down to the last chickpea, and you can read <Link to="/making">how it was built</Link>.
          </p>
        </div>
        <ol>
          {EPISODES.map((e) => (
            <li key={e.slug}>
              <Link to={`/story/${e.slug}`}>
                <img src={art(`/img/${e.picture}.webp`)} alt="" width={720} height={1280} loading="lazy" />
                <span>
                  <small>Part {e.day}</small>
                  <strong>{e.title}</strong>
                  {e.summary}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <AdSlot place="home" />

      <section className="section container">
        <h2>Everyone aboard has a job</h2>
        <p>{user?.pod ? 'You have yours. These are the people you’ll work with.' : 'Tap the one you want and book with it.'} {!user?.pod && <Link to="/crew">Read what each job is like</Link>}</p>
        <JobGrid status={status} to={(job) => (user?.pod ? `/crew/${job}` : `/book?job=${job}`)} />
      </section>

      <section className={`container ${s.sealed}`}>
        <img src={posterUrl('pod069')} alt="Pod 069: a sleep pod welded shut, lit red, with two eyes looking out" width={1200} height={1200} loading="lazy" />
        <div>
          <h2>Pod 069 is not available</h2>
          <p>It was welded shut when we found the ship. The heartbeat counter always reads one more than the passenger list, and that is where the extra one is. <Link to="/pod-069">Read what we know about it</Link>.</p>
          {!user?.pod && (
            <>
              <p>You can book the pod next to it.</p>
              <ButtonLink to="/book?pod=68" variant="danger">
                Sleep beside 069
              </ButtonLink>
            </>
          )}
        </div>
      </section>

      <section className="section container">
        <h2>What is ARK-100K?</h2>
        <div className={s.what}>
          <div>
            <h3>A story and a ship</h3>
            <p>ARK-100K is an animated story by @storiesbykyro about a colony ship that won’t leave until all of its beds are taken. This site is the ship: you can walk through it in 3D and book a bed. <Link to="/about">More about ARK-100K</Link></p>
          </div>
          <div>
            <h3>The name</h3>
            <p>An ark with 100,000 beds. It’s also written Ark100K, ARK 100K or ark100k, and the address is the same: ark100k.space.</p>
          </div>
          <div>
            <h3>The price</h3>
            <p>Nothing. One free pod for each person, and nothing on board is for sale.</p>
          </div>
        </div>
      </section>

      <Onward title="Could any of this really work?" links={TOPICS.map((t) => ({ to: `/science/${t.slug}`, name: t.title, note: t.summary, picture: thumbUrl(t.room) }))} />
    </>
  );
}
