import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { Section, Written } from '../content/types';
import { longDate, OPENED, pageInfo, parentOf } from '../lib/pages';
import p from '../pages/Page.module.css';
import { AdSlot } from './AdSlot';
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

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className={p.tableWrap}>
      <table className={p.specTable}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {cells.map((c, i) => (
                <td key={head[i + 1]} data-label={head[i + 1]}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The text of a written page. Also used on its own, on pages that are mostly pictures. */
export function Sections({ of }: { of: readonly Section[] }) {
  return of.map((x) => (
    <section key={x.title}>
      <h2>{x.title}</h2>
      {x.text.map((t) => (
        <p key={t.slice(0, 40)}>
          <Words>{t}</Words>
        </p>
      ))}
      {x.table && <Table {...x.table} />}
    </section>
  ));
}

/** Written text below a page of pictures. */
export const Reading = ({ of }: { of: readonly Section[] }) => (
  <div className={s.body}>
    <Sections of={of} />
  </div>
);

const count = (w: Written) => w.sections.reduce((n, x) => n + x.text.join(' ').split(' ').length, 0);

/**
 * A written page: title, a lead, a few short sections.
 * Places for ads: long pages have one between two sections and one at the end. `ad="end"` keeps only the
 * last one, for a story nobody should interrupt. Short pages, such as About, have none.
 */
export function Article({ id, title, written, picture, ad, children }: { id?: string; title: string; written: Written; picture?: ReactNode; ad?: 'end'; children?: ReactNode }) {
  const long = count(written) >= 300;
  const half = long && !ad ? Math.max(1, Math.floor(written.sections.length / 2)) : written.sections.length;
  const { pathname } = useLocation();
  const info = pageInfo(pathname);
  const up = parentOf(info.path);
  const day = info.updated ?? OPENED;
  return (
    <article id={id} className={`container ${s.article} ${picture ? s.pictured : ''}`}>
      <header>
        {up && (
          <p className={s.kicker}>
            <Link to={up.to}>{up.name}</Link>
          </p>
        )}
        <h1>{title}</h1>
        <p className={s.lead}>{written.lead}</p>
        {info.article && (
          <p className={s.byline}>
            By{' '}
            <Link to="/about">@storiesbykyro</Link>, last changed <time dateTime={day}>{longDate(day)}</time>
          </p>
        )}
      </header>
      {picture && <div className={s.picture}>{picture}</div>}
      <div className={s.body}>
        <Sections of={written.sections.slice(0, half)} />
        {long && !ad && <AdSlot key={`${title} 1`} place="read" />}
        <Sections of={written.sections.slice(half)} />
        {children}
        {(long || ad) && <AdSlot key={`${title} 2`} place="read" />}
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
