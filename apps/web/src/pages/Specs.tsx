import type { CSSProperties } from 'react';
import { AdSlot } from '../components/AdSlot';
import { Reading } from '../components/Article';
import { ButtonLink } from '../components/ui';
import { COMPARTMENTS } from '../compartments';
import { SHIP_TEXT } from '../content/overview';
import { art } from '../lib/art';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { YOUTUBE } from '../lib/site';
import { FACTS, PARTS, STILLS } from './specsData';
import s from './Specs.module.css';

export default function Specs() {
  const { user } = useAuth();
  return (
    <div className="container">
      <section className={s.drawing}>
        <header>
          <h1>The ship</h1>
          <p>From the nose down.</p>
        </header>
        <div className={s.hull}>
          <img src={art('/img/hull.webp')} alt="The ARK-100K seen from the front: white hull, gold stripes, two swept wings and five engines" width={982} height={1471} fetchPriority="high" />
          {PARTS.map((p) => (
            <i key={p.name} style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }} aria-hidden />
          ))}
        </div>
        <ol className={s.parts}>
          {PARTS.map((p) => (
            <li key={p.name} style={{ '--y': `${p.at[1]}%`, '--x': p.at[0] } as CSSProperties}>
              <h2>{p.name}</h2>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.facts}>
        <dl>
          {FACTS.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className={s.go}>
          <ButtonLink to="/ship">Visit the ship</ButtonLink>
          <ButtonLink to={user?.pod ? '/me' : '/book'} variant="ghost">
            {user?.pod ? 'My boarding pass' : 'Book your pod'}
          </ButtonLink>
        </div>
      </section>

      <section className="section">
        <Reading of={SHIP_TEXT} />
        <AdSlot place="read" />
        <h2 className={s.roomsTitle}>The nine rooms</h2>
        <ul className={s.rooms}>
          {COMPARTMENTS.map((c) => (
            <li key={c.slug}>
              <Link to={`/ship/rooms/${c.slug}`}>
                <strong>{c.title}</strong>
                {c.subtitle}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h2>As seen in the videos</h2>
        <p>
          Stills from the story so far.{' '}
          <a href={YOUTUBE} target="_blank" rel="noopener noreferrer">
            Watch it on YouTube
          </a>
        </p>
        <ul className={s.stills}>
          {STILLS.map((r) => (
            <li key={r.image}>
              <img src={art(`/img/${r.image}.webp`)} alt={`${r.name}, a still from the ARK-100K videos`} loading="lazy" width={720} height={1280} />
              <strong>{r.name}</strong>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
