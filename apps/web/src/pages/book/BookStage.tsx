import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BESIDE_069_VISUAL, HOLD_MINUTES, LORE_PODS, type HoldInfo, type MeUser, type MyPod, POD069_VISUAL, TOTAL_PODS, formatPod, visualIndexOf } from '@ark/shared';
import { View3D } from '../../components/View3D';
import { art } from '../../lib/art';
import { Loader, TopBar } from '../../components/Stage';
import { Alert, Button, ButtonLink } from '../../components/ui';
import { api, errorMessage, fieldErrors, HttpError } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { enginesOn } from '../../lib/engines';
import { useShipStatus } from '../../lib/useShipStatus';
import { useQuality, useReducedMotion } from '../../lib/useViewPrefs';
import { type ExteriorMeta, exteriorUrls, fetchJson } from '../../three/assets';
import { usePodData } from '../../three/hooks/usePodData';
import { podGrid } from '../../three/hull';
import ship from '../ship/Ship.module.css';
import s from './Book.module.css';
import { PodDoor } from '../../pass/PodRow';
import { tintOf } from '../../pass/theme';
import { BookingForm, type FormStep } from './BookingForm';
import { isFree, podFor } from './findPod';
import { type Choice, NumberPicker } from './NumberPicker';
import { SeatPicker } from './SeatPicker';

/** Booked pods never come loose, so nothing has to be known about them to make a first guess. */
const NONE: ReadonlyMap<number, unknown> = new Map();

const Experience = lazy(() => import('../../three/Experience'));

/** 069 has a light of its own but nothing to book: a tap on it opens the pods beside it. */
const sectionOf = (visual: number) => (visual === POD069_VISUAL ? BESIDE_069_VISUAL : visual);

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

/** One pod per passenger, for good: whoever has one gets their pass here, not another booking. */
function Aboard({ pod, wanted }: { pod: MyPod; wanted: number | null }) {
  return (
    <div className={s.offer}>
      <PodDoor look="you" blanket={tintOf(pod.department)} />
      <div>
        <h2>You’re in pod {formatPod(pod.number)}</h2>
        <p>
          Every passenger gets one pod, and this one is yours until launch day.
          {wanted && wanted !== pod.number && ` Pod ${formatPod(wanted)} is for someone else. Send them this link.`}
        </p>
      </div>
      <ButtonLink to="/me" wide>
        My boarding pass
      </ButtonLink>
    </div>
  );
}

/** Logged out, but a passenger already boarded from this browser. Usually that is the same person. */
function BoardedHere({ onSomeoneElse }: { onSomeoneElse: () => void }) {
  return (
    <>
      <h2>Already aboard?</h2>
      <p className={s.note}>Someone booked a pod from this browser before. If it was you, log in to see your boarding pass. Every passenger gets one pod.</p>
      <ButtonLink to="/login" state={{ from: '/me' }} wide>
        Log in
      </ButtonLink>
      <button className={s.back} onClick={onSomeoneElse}>
        That wasn’t me, I need a pod
      </button>
    </>
  );
}

/** Booking, one short screen at a time: a pod, a job, your details, the emailed code. Then the boarding pass prints. */
export default function BookStage() {
  const status = useShipStatus();
  const pods = usePodData(status?.podsVersion);
  const { user, loading, setUser, reload } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reducedMotion = useReducedMotion();
  const q = useQuality();
  const linked = Number(params.get('pod'));
  const linkedOk = Number.isInteger(linked) && linked >= 1 && linked <= TOTAL_PODS;

  const [meta, setMeta] = useState<ExteriorMeta | null>(null);
  const [visual, setVisual] = useState<number | null>(linkedOk ? sectionOf(visualIndexOf(linked)) : null);
  const [hold, setHold] = useState<HoldInfo | null>(null);
  // A link to one exact pod (a friend's pass, "beside 069") offers that pod before anything else.
  const [offer, setOffer] = useState<number | null>(linkedOk && !(linked in LORE_PODS) ? linked : null);
  const [choice, setChoice] = useState<Choice>(() => ({ text: String(podFor('surprise', NONE)), from: 'start' }));
  /** The section of the ship that lights up for the number in the box. */
  const [look, setLook] = useState<number | null>(null);
  const [boardedHere, setBoardedHere] = useState(false);
  const [step, setStep] = useState<FormStep>('job');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = useSecondsLeft(hold?.expiresAt ?? null);
  const panel = useRef<HTMLElement>(null);
  const mine = user?.pod ?? null;
  const asking = !user && boardedHere;

  useEffect(() => {
    fetchJson<ExteriorMeta>(exteriorUrls('high').meta).then(setMeta, () => undefined);
    // Coming back from sign-in: the seat is still held for this browser.
    api.get<{ hold: HoldInfo | null; boardedHere: boolean }>('/pods/hold').then(
      (r) => {
        setBoardedHere(r.boardedHere);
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

  // Sending the code made the hold longer: keep our clock in step for anyone who goes back to fix their email.
  useEffect(() => {
    if (step === 'code') api.get<{ hold: HoldInfo | null }>('/pods/hold').then((r) => r.hold && setHold(r.hold), () => undefined);
  }, [step]);

  // Picked a seat, then logged in to an account that already has one: let the seat go.
  useEffect(() => {
    if (!mine || !hold) return;
    setHold(null);
    void api.del('/pods/hold').catch(() => undefined);
  }, [mine, hold]);

  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [hold?.number, visual, step]);

  // Somebody booked the pod we suggested: suggest another. A typed number stays, and the box says what's wrong.
  useEffect(() => {
    if (choice.from === 'typed' || isFree(Number(choice.text), pods.claimed)) return;
    const pod = podFor(choice.from === 'start' ? 'surprise' : choice.from, pods.claimed);
    if (pod) setChoice({ text: String(pod), from: choice.from });
  }, [pods.claimed, choice]);

  // Turn the ship to the chosen pod, once the typing stops.
  useEffect(() => {
    const n = Number(choice.text);
    const t = setTimeout(() => setLook(choice.from !== 'start' && isFree(n, pods.claimed) ? visualIndexOf(n) : null), 400);
    return () => clearTimeout(t);
  }, [choice, pods.claimed]);

  const take = async (number: number) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ hold: HoldInfo }>('/pods/hold', { number });
      setHold(res.hold);
      setVisual(visualIndexOf(res.hold.number));
    } catch (err) {
      setError(errorMessage(err));
      const closest = fieldErrors(err).closest;
      if (closest) setChoice({ text: closest, from: 'typed' });
      if (offer) setVisual(null);
      // Booked in another tab in the meantime: show that pod.
      if (err instanceof HttpError && err.body.error === 'already_claimed') await reload();
    } finally {
      setOffer(null);
      setBusy(false);
    }
  };

  const release = async () => {
    await api.del('/pods/hold').catch(() => undefined);
    if (hold) setChoice({ text: String(hold.number), from: 'typed' });
    setHold(null);
    setStep('job');
    setVisual(null);
  };

  const onBooked = (u: MeUser) => {
    setHold(null);
    setUser(u);
    navigate('/me?new=1');
  };

  const names = user ? ['Pod', 'Job'] : ['Pod', 'Job', 'You', 'Email'];
  const stepNo = !hold ? 1 : { job: 2, details: 3, code: 4 }[step];
  const deck = hold ? podGrid().deckOf[visualIndexOf(hold.number)]! + 1 : 0;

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
              enginesOn={enginesOn(status)}
              pods={pods}
              myVisual={mine ? visualIndexOf(mine.number) : null}
              selected={mine ? visualIndexOf(mine.number) : (visual ?? (hold || offer || asking ? null : look))}
              onSelect={
                hold || mine || asking || loading
                  ? undefined
                  : (v) => {
                      setError(null);
                      setOffer(null);
                      setVisual(sectionOf(v));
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
        {!loading && !mine && !asking && (
          <ol className={s.steps} aria-label="Booking steps">
            {names.map((name, i) => (
              <li key={name} className={stepNo > i + 1 ? s.done : stepNo === i + 1 ? s.now : ''} aria-current={stepNo === i + 1 ? 'step' : undefined}>
                <b>{i + 1}</b>
                {name}
              </li>
            ))}
          </ol>
        )}
        {error && !mine && <Alert>{error}</Alert>}

        {loading ? (
          <p className={s.note}>One moment</p>
        ) : mine ? (
          <Aboard pod={mine} wanted={linkedOk && !(linked in LORE_PODS) ? linked : null} />
        ) : asking ? (
          <BoardedHere onSomeoneElse={() => setBoardedHere(false)} />
        ) : hold ? (
          <>
            <div className={s.ticket}>
              <strong>Pod {formatPod(hold.number)}</strong>
              <span>Deck {deck}</span>
              {/* While we wait for the emailed code, the seat stays held for as long as the code works. */}
              {step !== 'code' && (
                <time aria-label="Time left to book it">
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                </time>
              )}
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
            <Button wide disabled={busy} onClick={() => take(offer)}>
              {busy ? 'One moment' : 'Take this pod'}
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
          <NumberPicker
            choice={choice}
            onChoice={(c) => {
              setError(null);
              setChoice(c);
              // The places are below the number: on a small phone it has scrolled away by now.
              if (c.from !== 'typed') panel.current?.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
            }}
            pods={pods}
            busy={busy}
            onTake={take}
          >
            <p className={s.note}>
              Or tap the ship and point at a seat.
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
          </NumberPicker>
        ) : (
          <>
            <h2>Choose your seat</h2>
            <SeatPicker visual={visual} busy={busy} onVisual={setVisual} onPick={take} />
            <button className={s.back} onClick={() => setVisual(null)}>
              Choose by number instead
            </button>
          </>
        )}
      </aside>
    </main>
  );
}
