import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { DEPARTMENTS } from '@ark/shared';
import { compartment, COMPARTMENTS, thumbUrl } from '../../compartments';
import type { Compartment } from '../../compartments/types';
import { Article, Onward } from '../../components/Article';
import { JOB_ROOM } from '../../content/jobRooms';
import { ROOM_TEXT } from '../../content/rooms';
import { Footer } from '../../components/layout/Layout';
import { useMounted } from '../../lib/useMounted';
import { posterSmallUrl } from '../../pass/theme';
import s from './Room.module.css';

const Walkthrough = lazy(() => import('./Walkthrough'));

function RoomPage({ room }: { room: Compartment }) {
  const mounted = useMounted();
  const view = useRef<HTMLDivElement>(null);
  const [awake, setAwake] = useState(true);
  const text = ROOM_TEXT[room.slug]!;
  const at = COMPARTMENTS.indexOf(room);
  const near = [COMPARTMENTS[at - 1], COMPARTMENTS[at + 1]].filter((c) => c !== undefined);
  const jobs = DEPARTMENTS.filter((d) => JOB_ROOM[d.slug] === room.slug);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const io = new IntersectionObserver(([e]) => e && setAwake(e.intersectionRatio > 0.35), { threshold: [0.3, 0.4] });
    if (view.current) io.observe(view.current);
    return () => io.disconnect();
  }, [room]);

  const still = <img src={thumbUrl(room.slug)} alt={`${room.title} of the ARK-100K. ${room.subtitle}`} width={640} height={360} />;
  return (
    <>
      <main className={s.page}>
        <div className={s.view} ref={view}>
          {mounted ? (
            <Suspense fallback={still}>
              <Walkthrough room={room} awake={awake} />
            </Suspense>
          ) : (
            still
          )}
        </div>
        <a className={s.read} href="#about">
          About this room
          <svg viewBox="0 0 16 10" aria-hidden>
            <path d="M2 2l6 6 6-6" />
          </svg>
        </a>
        <Article id="about" title={room.title} written={text}>
          <h2>What’s in the room</h2>
          <ul className={s.things}>
            {room.things.map((t) => (
              <li key={t.name}>
                <strong>{t.name}</strong>
                {t.detail}
              </li>
            ))}
          </ul>
        </Article>
        <Onward
          title="Where to next"
          links={[
            ...near.map((c) => ({ to: `/ship/rooms/${c.slug}`, name: c.title, note: c.subtitle, picture: thumbUrl(c.slug) })),
            ...jobs.map((d) => ({ to: `/crew/${d.slug}`, name: `Work here: ${d.name}`, note: d.blurb, picture: posterSmallUrl(d.slug) })),
          ]}
        />
      </main>
      <Footer />
    </>
  );
}

/** One page per compartment: /ship/rooms/:slug. The 3D room on top, what there is to know about it below. */
export default function Room() {
  const room = compartment(useParams().slug);
  return room ? <RoomPage room={room} /> : <Navigate to="/ship" replace />;
}
