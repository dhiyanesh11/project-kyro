import { formatPod } from '@ark/shared';
import { AdSlot } from '../components/AdSlot';
import { Reading } from '../components/Article';
import { COUNT_FROM } from '../components/HudPill';
import { JobGrid } from '../components/ShipInfo';
import { ButtonLink } from '../components/ui';
import { CREW_TEXT } from '../content/overview';
import { fmt } from '../lib/format';
import { useAuth } from '../lib/auth';
import { useShipStatus } from '../lib/useShipStatus';
import s from './Page.module.css';

export default function Crew() {
  const status = useShipStatus();
  const { user } = useAuth();
  const onBoard = status?.onBoard ?? 0;
  return (
    <div className="container">
      <header className={s.pageHead}>
        <h1>The crew</h1>
        <p>{onBoard >= COUNT_FROM ? `${fmt(onBoard)} people have a pod and a job on this ship.` : 'Boarding is open, and every job still needs people.'} Tap a job to read what it’s like. You only see the names of passengers who chose to show theirs.</p>
      </header>
      <JobGrid status={status} to={(job) => `/crew/${job}`} />
      <section className="section">
        <Reading of={CREW_TEXT} />
        <AdSlot place="read" />
      </section>
      <section className={s.latest}>
        <div>
          <h2>Latest to board</h2>
          {!user?.pod && <ButtonLink to="/book">Book your pod</ButtonLink>}
        </div>
        {status?.recent.length ? (
          <ul>
            {status.recent.map((r) => (
              <li key={r.pod}>
                <strong>{formatPod(r.pod)}</strong>
                <span>{r.name ? `@${r.name}` : 'Crew member'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nobody yet. The first passenger gets the top line here, and number 0001 on their boarding pass.</p>
        )}
      </section>
    </div>
  );
}
