import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HOLD_MINUTES, LORE_PODS, type HoldInfo, type MeUser, POD_069, type Spot, TOTAL_PODS, formatPod, visualIndexOf } from '@ark/shared';
import { View3D } from '../../components/View3D';
import { art } from '../../lib/art';
import { Loader, TopBar } from '../../components/Stage';
import { Alert, Button } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useShipStatus } from '../../lib/useShipStatus';
import { useQuality, useReducedMotion } from '../../lib/useViewPrefs';
import { type ExteriorMeta, exteriorUrls, fetchJson } from '../../three/assets';
import { usePodData } from '../../three/hooks/usePodData';
import { podGrid } from '../../three/hull';
import ship from '../ship/Ship.module.css';
import s from './Book.module.css';
import { PodDoor } from '../../pass/PodRow';
import { BookingForm, type FormStep } from './BookingForm';
import { SpotIcon } from './SpotIcon';
import { SeatPicker } from './SeatPicker';

const Experience = lazy(() => import('../../three/Experience'));

const SPOTS: { spot: Exclude<Spot, 'surprise'>; title: string }[] = [
  { spot: 'window', title: 'By a window' },
  { spot: 'engine', title: 'By the engines' },
  { spot: 'beside069', title: 'Near Pod 069' },
];

function useSecondsLeft(until: number | null): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  return until ? Math.max(0, Math.round((until - now) / 1000)) : 0;
}

/** Booking, one short screen at a time: a pod, a job, your details, the emailed code. Then the boarding pass prints. */
export default function Book() {
  const status = useShipStatus();
  const pods = usePodData(status?.podsVersion);
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reducedMotion = useReducedMotion();
  const q = useQuality();
  const linked = Number(params.get('pod'));
  const linkedOk = Number.isInteger(linked) && linked >= 1 && linked <= TOTAL_PODS;

  const [meta, setMeta] = useState<ExteriorMeta | null>(null);
  const [visual, setVisual] = useState<number | null>(linkedOk ? visualIndexOf(linked === POD_069 ? POD_069 - 1 : linked) : null);
  const [hold, setHold] = useState<HoldInfo | null>(null);
  // A link to one exact pod (a friend's pass, "beside 069") offers that pod before anything else.
  const [offer, setOffer] = useState<number | null>(linkedOk && !(linked in LORE_PODS) ? linked : null);
  const [step, setStep] = useState<FormStep>('job');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = useSecondsLeft(hold?.expiresAt ?? null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    fetchJson<ExteriorMeta>(exteriorUrls('high').meta).then(setMeta, () => undefined);
    // Coming back from sign-in: the seat is still held for this browser.
    api.get<{ hold: HoldInfo | null }>('/pods/hold').then(
      (r) => {
        if (!r.hold) return;
        setHold(r.hold);
        setOffer(null);
        setVisual(visualIndexOf(r.hold.number));
      },
      () => undefined,
    );
  }, []);

  useEffect(() => {
    if (hold && left === 0 && Date.now() >= hold.expiresAt && step !== 'code') {
      setHold(null);
      setError('Your hold ran out. Pick a seat again.');
    }
  }, [hold, left, step]);

  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [hold?.number, visual, step]);

  const take = async (body: { number: number } | { spot: Spot }) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ hold: HoldInfo }>('/pods/hold', body);
      setHold(res.hold);
      setVisual(visualIndexOf(res.hold.number));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setOffer(null);
      setBusy(false);
    }
  };

  const release = async () => {
    await api.del('/pods/hold').catch(() => undefined);
    setHold(null);
    setStep('job');
    setVisual(null);
  };

  const onBooked = (u: MeUser) => {
    setUser(u);
    navigate('/me?new=1');
  };

  const names = user?.pod ? ['Pod', 'Confirm'] : user ? ['Pod', 'Job'] : ['Pod', 'Job', 'You', 'Email'];
  const stepNo = !hold ? 1 : { job: 2, details: 3, code: 4 }[step];
  const deck = hold ? podGrid().deckOf[visualIndexOf(hold.number)]! + 1 : 0;
  const onBoard = status?.onBoard ?? 0;

  return (
    <main className={ship.stage}>
      <View3D quiet picture={art('/ship/hero.webp')}>
        {meta && (
          <Suspense fallback={null}>
            <Experience
              label="X-ray view of the ship: tap a section to see its pods"
              meta={meta}
              quality={q.quality}
              xray
              panel
              reducedMotion={reducedMotion}
              onBoard={onBoard}
              pods={pods}
              myVisual={user?.pod ? visualIndexOf(user.pod.number) : null}
              selected={visual}
              onSelect={
                hold
                  ? undefined
                  : (v) => {
                      setError(null);
                      setOffer(null);
                      setVisual(v);
                    }
              }
              onQualityDrop={q.drop}
            />
          </Suspense>
        )}
      </View3D>
      <Loader label="Scanning the hull" />
      <TopBar back="/" backLabel="Home" quality={q.quality} onQuality={q.toggle} />

      <aside className={`${s.panel} ${hold ? s.tall : ''}`} ref={panel} aria-label="Book a pod">
        <ol className={s.steps} aria-label="Booking steps">
          {names.map((name, i) => (
            <li key={name} className={stepNo > i + 1 ? s.done : stepNo === i + 1 ? s.now : ''} aria-current={stepNo === i + 1 ? 'step' : undefined}>
              <b>{i + 1}</b>
              {name}
            </li>
          ))}
        </ol>
        {error && <Alert>{error}</Alert>}

        {hold ? (
          <>
            <div className={s.ticket}>
              <strong>Pod {formatPod(hold.number)}</strong>
              <span>Deck {deck}</span>
              <time aria-label="Time left to book it">
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
              </time>
              <button onClick={release}>Change</button>
            </div>
            <BookingForm pod={hold.number} user={user} job={params.get('job')} onBooked={onBooked} onStep={setStep} />
          </>
        ) : offer ? (
          <div className={s.offer}>
            <PodDoor look="free" blanket="" />
            <div>
              <h2>Pod {formatPod(offer)}</h2>
              <p>Deck {podGrid().deckOf[visualIndexOf(offer)]! + 1}. We hold it for {HOLD_MINUTES} minutes while you board.</p>
            </div>
            <Button wide disabled={busy} onClick={() => take({ number: offer })}>
              {busy ? 'One moment' : user?.pod ? 'Move to this pod' : 'Take this pod'}
            </Button>
            <button
              className={s.back}
              onClick={() => {
                setOffer(null);
                setVisual(null);
              }}
            >
              Choose another
            </button>
          </div>
        ) : visual === null ? (
          <>
            <h2>{user?.pod ? 'Where do you want to move?' : 'Where do you want to sleep?'}</h2>
            <Button wide disabled={busy} onClick={() => take({ spot: 'surprise' })}>
              {busy ? 'One moment' : 'Pick a pod for me'}
            </Button>
            <div className={s.spots}>
              {SPOTS.map((x) => (
                <button key={x.spot} disabled={busy} onClick={() => take({ spot: x.spot })}>
                  <SpotIcon spot={x.spot} />
                  {x.title}
                </button>
              ))}
            </div>
            <p className={s.note}>
              Or tap the ship to choose the exact seat.
              {!user && (
                <>
                  {' '}
                  Already aboard?{' '}
                  <Link to="/login" state={{ from: '/me' }}>
                    Log in
                  </Link>
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <h2>Choose your seat</h2>
            <SeatPicker visual={visual} user={user} busy={busy} onVisual={setVisual} onPick={(n) => take({ number: n })} />
            <button className={s.back} onClick={() => setVisual(null)}>
              Pick one for me instead
            </button>
          </>
        )}
      </aside>
    </main>
  );
}
