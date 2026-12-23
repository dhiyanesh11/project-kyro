import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { COMPARTMENTS, thumbUrl } from '../compartments';
import plan from '../compartments/cutaway.json';
import { art } from '../lib/art';
import s from './Cutaway.module.css';

const boxes = plan.rooms as unknown as Record<string, [number, number, number, number]>;
// COMPARTMENTS runs nose to engines, like the picture.
const ROOMS = COMPARTMENTS;

/** The ship cut open. Every lit room is a door: point at one, in the picture or in the list, and both light up. */
export function Cutaway() {
  const [on, setOn] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const ship = useRef<HTMLDivElement>(null);
  // The hull is closed when the ship scrolls into view, then slides away.
  useEffect(() => {
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setOpen(true), { threshold: 0.45 });
    if (ship.current) io.observe(ship.current);
    return () => io.disconnect();
  }, []);
  const point = (slug: string) => ({ onPointerEnter: () => setOn(slug), onPointerLeave: () => setOn(null), onFocus: () => setOn(slug), onBlur: () => setOn(null) });
  return (
    <div className={s.plan}>
      <div ref={ship} className={`${s.ship} ${open ? s.open : ''}`} style={{ aspectRatio: `${plan.width} / ${plan.height}` }}>
        <img src={art('/img/cutaway.webp')} alt="The ship cut open: rows of sleep pods with nine rooms between them" width={plan.width} height={plan.height} loading="lazy" />
        <img className={s.hull} src={art('/img/hull.webp')} alt="" width={plan.width} height={plan.height} loading="lazy" />
        {ROOMS.map((c) => {
          const [x, y, w, h] = boxes[c.slug]!;
          return <Link key={c.slug} to={`/ship/rooms/${c.slug}`} tabIndex={-1} aria-hidden className={on === c.slug ? s.on : ''} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} {...point(c.slug)} />;
        })}
      </div>
      <ol className={s.rooms}>
        {ROOMS.map((c) => (
          <li key={c.slug}>
            <Link to={`/ship/rooms/${c.slug}`} className={on === c.slug ? s.on : ''} {...point(c.slug)}>
              <span>
                <strong>{c.title}</strong>
                {c.subtitle}
              </span>
              <img src={thumbUrl(c.slug)} alt="" loading="lazy" width={640} height={360} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
