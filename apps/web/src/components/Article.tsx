import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Written } from '../content/types';
import s from './Article.module.css';

/** Turns [text](/address) into links. Everything else is plain text. */
function Words({ children }: { children: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!m) return part;
    return m[2]!.startsWith('/') ? (
      <Link key={i} to={m[2]!}>
        {m[1]}
      </Link>
    ) : (
      <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer">
        {m[1]}
      </a>
    );
  });
}

/** A written page: title, a lead, a few short sections. */
export function Article({ id, title, kicker, written, picture, children }: { id?: string; title: string; kicker?: string; written: Written; picture?: ReactNode; children?: ReactNode }) {
  return (
    <article id={id} className={`container ${s.article} ${picture ? s.pictured : ''}`}>
      <header>
        {kicker && <p className={s.kicker}>{kicker}</p>}
        <h1>{title}</h1>
        <p className={s.lead}>{written.lead}</p>
      </header>
      {picture && <div className={s.picture}>{picture}</div>}
      <div className={s.body}>
        {written.sections.map((x) => (
          <section key={x.title}>
            <h2>{x.title}</h2>
            {x.text.map((t) => (
              <p key={t.slice(0, 40)}>
                <Words>{t}</Words>
              </p>
            ))}
          </section>
        ))}
        {children}
      </div>
    </article>
  );
}

export interface Onwards {
  to: string;
  name: string;
  note: string;
  picture?: string;
}

/** The way on from a written page. */
export function Onward({ title, links }: { title: string; links: Onwards[] }) {
  return (
    <nav className={`container ${s.onward}`} aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to}>
              {l.picture && <img src={l.picture} alt="" loading="lazy" width={160} height={110} />}
              <span>
                <strong>{l.name}</strong>
                {l.note}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
