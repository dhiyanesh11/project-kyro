import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { COMPARTMENTS, thumbUrl } from '../compartments';
import { stored } from '../lib/safe';
import s from './CompartmentRail.module.css';

/** Every room, one tap away. Slides down out of the way; the choice is remembered. */
export function CompartmentRail({ current }: { current?: string }) {
  const [open, setOpen] = useState(() => {
    const saved = stored.get('ark.rail');
    return saved ? saved === 'open' : window.innerWidth >= 900 && window.innerHeight >= 560;
  });
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current]');
    if (el && list.current) list.current.scrollLeft = el.offsetLeft - (list.current.clientWidth - el.clientWidth) / 2;
  }, [current, open]);

  return (
    <div className={`${s.dock} ${open ? '' : s.closed}`}>
      <button
        className={s.tab}
        aria-expanded={open}
        aria-controls="room-rail"
        onClick={() => {
          stored.set('ark.rail', open ? 'closed' : 'open');
          setOpen(!open);
        }}
      >
        Rooms
        <svg viewBox="0 0 16 10" aria-hidden>
          <path d="M2 2l6 6 6-6" />
        </svg>
      </button>
      <div className={s.fold}>
      <nav id="room-rail" ref={list} className={s.rail} aria-label="Rooms" inert={!open}>
        {COMPARTMENTS.map((c) => (
          <Link key={c.slug} to={`/ship/rooms/${c.slug}`} className={s.item} aria-current={c.slug === current ? 'page' : undefined} replace={!!current}>
            <img src={thumbUrl(c.slug)} alt="" width={160} height={90} loading="lazy" />
            <span>{c.title}</span>
          </Link>
        ))}
      </nav>
      </div>
    </div>
  );
}
