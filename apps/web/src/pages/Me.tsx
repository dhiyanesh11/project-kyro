import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { DeviceInfo, MeUser, MyPod } from '@ark/shared';
import { Alert, Button, ButtonLink, Field, Switch } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { art } from '../lib/art';
import { timeAgo } from '../lib/format';
import { BoardingPass } from '../pass/BoardingPass';
import type { PassData } from '../pass/drawPass';
import { PodRow } from '../pass/PodRow';
import { passLink } from '../pass/share';
import { ShareActions } from '../pass/ShareActions';
import { tintOf } from '../pass/theme';
import { usePublicPass } from '../pass/usePublicPass';
import s from './Me.module.css';

function Pass({ user, pod, fresh, onUser }: { user: MeUser; pod: MyPod; fresh: boolean; onUser: (u: MeUser) => void }) {
  const [saving, setSaving] = useState(false);
  const { pass } = usePublicPass(pod.number);
  const named = pod.showPublic && user.ageBand === 'adult';
  const mine = useMemo<PassData>(
    () => ({
      pod: pod.number,
      deck: pod.deck,
      department: pod.department,
      name: user.username,
      boardingNo: user.boardingNo,
      boardedAt: pod.claimedAt,
      link: passLink(pod.number),
    }),
    [pod, user],
  );
  const showName = async (on: boolean) => {
    setSaving(true);
    try {
      onUser(await api.patch<MeUser>('/pods/visibility', { showPublic: on }));
    } catch {
      /* the switch stays where it was */
    } finally {
      setSaving(false);
    }
  };
  const shared = useMemo<PassData>(() => ({ ...mine, name: named ? user.username : null }), [mine, named, user.username]);

  return (
    <section className={s.top}>
      <div className={s.pass}>
        <BoardingPass data={mine} print={fresh} />
      </div>
      <div className={s.side}>
        <h1>{fresh ? 'You’re aboard' : `Welcome back, ${user.username}`}</h1>
        <p className={s.lead}>{fresh ? 'This is your boarding pass. The pod is yours until launch day.' : 'Your pod is ready. Keep this pass until launch day.'}</p>
        <ShareActions data={shared} />
        {user.ageBand === 'adult' ? (
          <Switch label="Show my name to others" note={named ? 'On the shared pass and the seat map' : 'Off: the shared pass says “Crew member”'} checked={pod.showPublic} disabled={saving} onChange={showName} />
        ) : (
          <p className={s.small}>The shared copy says “Crew member” in place of your name, because you’re under 18.</p>
        )}

        {pass && (
          <div className={s.next}>
            <h2>Who sleeps next to you</h2>
            <PodRow pod={pod.number} name="You" nextDoor={pass.nextDoor} tint={tintOf(pod.department)} />
            <p className={s.small}>
              {pass.nextDoor.some((n) => n.state === 'free')
                ? 'Send your link to a friend. It opens on the free pod beside you.'
                : pass.freePod
                  ? 'Send your link to a friend. It opens on the closest free pod.'
                  : 'Every pod near you is taken.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function NoPod() {
  return (
    <section className={s.empty}>
      <img src={art('/img/posters/observation.webp')} alt="" width={960} height={1200} />
      <div>
        <h1>You don’t have a pod yet</h1>
        <p>Every passenger gets one. Pick a spot on the ship and we’ll print your boarding pass.</p>
        <ButtonLink to="/book">Choose my pod</ButtonLink>
      </div>
    </section>
  );
}

/** A setting that opens in place. */
function Fold({ title, note, danger, children }: { title: string; note?: string; danger?: boolean; children: ReactNode }) {
  return (
    <details className={`${s.fold} ${danger ? s.danger : ''}`}>
      <summary>
        <span>
          {title}
          {note && <small>{note}</small>}
        </span>
        <svg viewBox="0 0 16 10" aria-hidden>
          <path d="M2 2l6 6 6-6" />
        </svg>
      </summary>
      <div>{children}</div>
    </details>
  );
}

function Devices({ onLogoutAll }: { onLogoutAll: () => void }) {
  const [devices, setDevices] = useState<DeviceInfo[] | null>(null);
  const load = useCallback(() => api.get<DeviceInfo[]>('/me/devices').then(setDevices, () => undefined), []);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <Fold title="Devices" note={devices ? `${devices.length === 1 ? 'One browser logs' : `${devices.length} browsers log`} in without a code` : undefined}>
      <ul className={s.devices}>
        {devices?.map((d) => (
          <li key={d.id}>
            <span>
              {d.label}
              <small>{d.current ? 'This device' : d.trustedAt ? `Last seen ${timeAgo(d.lastSeenAt)}` : 'Not confirmed yet'}</small>
            </span>
            {!d.current && (
              <button type="button" className={s.textBtn} onClick={() => api.del(`/me/devices/${d.id}`).then(load, load)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className={s.textBtn} onClick={onLogoutAll}>
        Log out on every device
      </button>
    </Fold>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <Fold title="Delete my account" danger>
      <p>This removes your account, your pod and your devices. It can’t be undone.</p>
      {error && <Alert>{error}</Alert>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          api.del('/me', { password }).then(onDeleted, (err: unknown) => setError(errorMessage(err)));
        }}
      >
        <Field label="Your password" name="delete-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="danger" disabled={!password}>
          Delete my account
        </Button>
      </form>
    </Fold>
  );
}

export default function Me() {
  const { user, loading, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [fresh] = useState(params.has('new'));

  // A reload or a bookmark shouldn't print the pass again.
  useEffect(() => {
    if (params.has('new')) navigate('/me', { replace: true });
  }, [params, navigate]);

  if (loading) return <div className="container section">Loading</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: '/me' }} />;

  // Leave the page first: without a user it would send them to the log-in page.
  const leave = (everywhere = false) => {
    navigate('/');
    void logout(everywhere);
  };

  return (
    <div className={`container ${s.page}`}>
      {user.pod ? <Pass user={user} pod={user.pod} fresh={fresh} onUser={setUser} /> : <NoPod />}
      <section className={s.settings} aria-label="Settings">
        {user.pod && (
          <Link to="/book" className={s.line}>
            <span>Move to another pod</span>
            <svg viewBox="0 0 10 16" aria-hidden>
              <path d="M2 2l6 6-6 6" />
            </svg>
          </Link>
        )}
        <Devices onLogoutAll={() => leave(true)} />
        <a href={api.streamUrl('/me/export')} className={s.line} download>
          <span>
            Download my data
            <small>Everything we store about you, in one file</small>
          </span>
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M8 1v9M4 7l4 4 4-4M2 15h12" />
          </svg>
        </a>
        <button type="button" className={s.line} onClick={() => leave()}>
          <span>
            Log out
            <small>{user.emailHint}</small>
          </span>
        </button>
        <DeleteAccount
          onDeleted={() => {
            navigate('/');
            setUser(null);
          }}
        />
      </section>
    </div>
  );
}
