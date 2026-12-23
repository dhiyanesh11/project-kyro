import { Link } from 'react-router-dom';
import { DEPARTMENTS, type ShipStatus } from '@ark/shared';
import { fmt } from '../lib/format';
import { posterSmallUrl, posterUrl, tintOf } from '../pass/theme';
import s from './ShipInfo.module.css';

/** Eight jobs as posters. `to` says what a tap opens: booking with that job, or the page about it. */
export function JobGrid({ status, to }: { status: ShipStatus | null; to: (job: string) => string }) {
  return (
    <ul className={s.jobs}>
      {DEPARTMENTS.map((d) => {
        const n = status?.departments[d.slug] ?? 0;
        const poster = (
          <>
            <span className={s.poster}>
              <img src={posterSmallUrl(d.slug)} srcSet={`${posterSmallUrl(d.slug)} 480w, ${posterUrl(d.slug)} 960w`} sizes="(min-width: 760px) 270px, 46vw" alt="" loading="lazy" width={480} height={600} />
            </span>
            <strong>{d.name}</strong>
            <span>{d.blurb}</span>
            {n > 0 && <span className={s.count}>{n === 1 ? '1 person' : `${fmt(n)} people`} so far</span>}
          </>
        );
        return (
          <li key={d.slug} style={{ '--tint': tintOf(d.slug) } as React.CSSProperties}>
            <Link to={to(d.slug)}>{poster}</Link>
          </li>
        );
      })}
    </ul>
  );
}
