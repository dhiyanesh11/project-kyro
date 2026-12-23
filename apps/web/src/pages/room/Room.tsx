import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { compartment, thumbUrl } from '../../compartments';
import type { Compartment } from '../../compartments/types';
import { CompartmentRail } from '../../components/CompartmentRail';
import { View3D } from '../../components/View3D';
import { Loader, TopBar } from '../../components/Stage';
import { art } from '../../lib/art';
import { stored } from '../../lib/safe';
import { useQuality } from '../../lib/useViewPrefs';
import { fetchJson } from '../../three/assets';
import { FirstPerson, type Tap, TapMarker } from '../../three/interior/FirstPerson';
import { RoomModel, type RoomData } from '../../three/interior/RoomModel';
import pins from '../../three/exterior/pins.module.css';
import ship from '../ship/Ship.module.css';
import s from './Room.module.css';

const touch = matchMedia('(pointer: coarse)').matches;
const HINT = touch ? 'Left thumb walks, right thumb looks. Tap things to see what they are.' : 'W A S D walks, arrows turn, drag looks around. Two-finger scroll walks too. Click things to see what they are.';

function Walkthrough({ room }: { room: Compartment }) {
  const navigate = useNavigate();
  const q = useQuality();
  const pad = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<RoomData | null>(null);
  const [failed, setFailed] = useState(false);
  const [about, setAbout] = useState(false);
  const [tap, setTap] = useState<Tap | null>(null);
  const [hint, setHint] = useState(() => !stored.get('ark.walked'));

  useEffect(() => {
    setData(null);
    setFailed(false);
    setAbout(false);
    setTap(null);
    fetchJson<RoomData>(art(`/ship/rooms/${room.slug}.json`)).then(setData, () => setFailed(true));
  }, [room]);

  const go = useCallback((slug: string) => navigate(`/ship/rooms/${slug}`), [navigate]);
  const onUse = useCallback(() => {
    if (stored.get('ark.walked')) return;
    stored.set('ark.walked', '1');
    window.setTimeout(() => setHint(false), 2500);
  }, []);

  return (
    <main className={`${ship.stage} ${ship.hideNarrow}`}>
      <View3D key={room.slug} picture={thumbUrl(room.slug)}>
        <Canvas
          dpr={q.quality === 'high' ? [1, 2] : [1, 1.4]}
          camera={{ near: 0.05, far: 1500 }}
          gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
          fallback={<div style={{ padding: 24 }}>Your browser can’t show 3D. Try Chrome or Safari on a newer device.</div>}
          role="group"
          aria-label={`Inside the ship: ${room.title}`}
        >
          <Suspense fallback={null}>{data && <RoomModel key={room.slug} slug={room.slug} data={data} quality={q.quality} />}</Suspense>
          {room.doors.map((d) => (
            <Html key={d.to} position={d.at} center zIndexRange={[12, 0]}>
              <button className={pins.door} onClick={() => go(d.to)}>
                {compartment(d.to)?.title}
              </button>
            </Html>
          ))}
          {tap && <TapMarker at={tap.at} />}
          <FirstPerson room={room} pad={pad} onTap={setTap} onDoor={go} onUse={onUse} />
        </Canvas>
      </View3D>
      <div className={s.pad} ref={pad} aria-hidden>
        <i />
      </div>
      <Loader label={`Opening the ${room.title.toLowerCase()}`} />
      {failed && (
        <p className={s.failed} role="alert">
          This room didn’t load. Check your connection, then reload the page.
        </p>
      )}

      <TopBar back="/ship" backLabel="Ship" quality={q.quality} onQuality={q.toggle}>
        <div className={s.about}>
          <button aria-expanded={about} onClick={() => setAbout((v) => !v)}>
            <h1>{room.title}</h1>
            <svg viewBox="0 0 16 10" aria-hidden>
              <path d="M2 2l6 6 6-6" />
            </svg>
          </button>
          {about && (
            <div className={s.sheet}>
              <p>{room.about}</p>
              <h2>In this room</h2>
              <ul>
                {room.things.map((t) => (
                  <li key={t.name}>
                    <details name="things">
                      <summary>{t.name}</summary>
                      {t.detail}
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </TopBar>

      <div className={ship.dock}>
        {tap ? (
          <div className={s.card} role="status">
            <div>
              <strong>{tap.thing.name}</strong>
              <p>{tap.thing.detail}</p>
            </div>
            <button onClick={() => setTap(null)} aria-label="Close">
              <svg viewBox="0 0 14 14" aria-hidden>
                <path d="M2 2l10 10M12 2 2 12" />
              </svg>
            </button>
          </div>
        ) : (
          hint && <p className={ship.hint}>{HINT}</p>
        )}
        <CompartmentRail current={room.slug} />
      </div>
    </main>
  );
}

/** One page per compartment: /ship/rooms/:slug. */
export default function Room() {
  const room = compartment(useParams().slug);
  return room ? <Walkthrough room={room} /> : <Navigate to="/ship" replace />;
}
