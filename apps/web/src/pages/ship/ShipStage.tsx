import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { visualIndexOf } from '@ark/shared';
import { CompartmentRail } from '../../components/CompartmentRail';
import { COUNT_FROM } from '../../components/HudPill';
import { View3D } from '../../components/View3D';
import { art } from '../../lib/art';
import { Loader, TopBar } from '../../components/Stage';
import { Button, ButtonLink } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { fmt } from '../../lib/format';
import { enginesOn } from '../../lib/engines';
import { useShipStatus } from '../../lib/useShipStatus';
import { useQuality, useReducedMotion } from '../../lib/useViewPrefs';
import { type ExteriorMeta, exteriorUrls, fetchJson } from '../../three/assets';
import { usePodData } from '../../three/hooks/usePodData';
import s from './Ship.module.css';

const Experience = lazy(() => import('../../three/Experience'));

/** Visiting: look around, see inside, walk the compartments. Nothing can be booked from here. */
export default function ShipStage() {
  const status = useShipStatus();
  const pods = usePodData(status?.podsVersion);
  const { user } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const q = useQuality();
  const [meta, setMeta] = useState<ExteriorMeta | null>(null);
  const [failed, setFailed] = useState(false);
  const [xray, setXray] = useState(false);
  const onBoard = status?.onBoard ?? 0;

  useEffect(() => {
    fetchJson<ExteriorMeta>(exteriorUrls('high').meta).then(setMeta, () => setFailed(true));
  }, []);

  return (
    <main className={s.stage}>
      <View3D picture={art('/ship/hero.webp')}>
        {meta && (
          <Suspense fallback={null}>
            <Experience
              label="The ARK-100K on its launch pad"
              meta={meta}
              quality={q.quality}
              xray={xray}
              reducedMotion={reducedMotion}
              enginesOn={enginesOn(status)}
              pods={pods}
              myVisual={user?.pod ? visualIndexOf(user.pod.number) : null}
              selected={null}
              onEnterRoom={xray ? (slug) => navigate(`/ship/rooms/${slug}`) : undefined}
              onQualityDrop={q.drop}
            />
          </Suspense>
        )}
      </View3D>
      <Loader label="Opening the launch pad" />
      {failed && (
        <p className={s.failed} role="alert">
          The ship didn’t load. Check your connection, then reload the page.
        </p>
      )}
      <TopBar back="/" backLabel="Home" quality={q.quality} onQuality={q.toggle} />

      {xray && (
        <div className={s.legend} aria-label="Pod colours">
          <span>
            <i className={s.lAboard} />
            {onBoard >= COUNT_FROM ? `${fmt(onBoard)} passengers aboard` : 'Booked pod'}
          </span>
          {user?.pod && (
            <span>
              <i className={s.lMine} />
              Your pod
            </span>
          )}
          <span>
            <i className={s.l069} />
            Pod 069, sealed
          </span>
        </div>
      )}

      <div className={s.dock}>
        <p className={s.hint}>{xray ? 'Tap a room to walk inside' : 'Drag to walk around the ship'}</p>
        <div className={s.controls}>
          <Button variant="cyan" onClick={() => setXray((v) => !v)}>
            {xray ? 'Show the hull' : 'See inside'}
          </Button>
          <ButtonLink to={user?.pod ? '/me' : '/book'}>{user?.pod ? 'My boarding pass' : 'Book your pod'}</ButtonLink>
        </div>
        <CompartmentRail />
      </div>
    </main>
  );
}
