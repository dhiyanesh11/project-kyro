import { Link, useParams } from 'react-router-dom';
import { formatPod, TOTAL_PODS } from '@ark/shared';
import { ButtonLink } from '../components/ui';
import { useAuth } from '../lib/auth';
import { BoardingPass } from '../pass/BoardingPass';
import { PodRow } from '../pass/PodRow';
import { passLink } from '../pass/share';
import { tintOf } from '../pass/theme';
import { usePublicPass } from '../pass/usePublicPass';
import s from './Me.module.css';

/** What a friend sees after opening a shared pass: whose pod it is, and the free one next to it. */
export default function Pass() {
  const raw = Number(useParams().pod);
  const pod = Number.isInteger(raw) && raw >= 1 && raw <= TOTAL_PODS ? raw : undefined;
  const { pass, missing, failed } = usePublicPass(pod);
  const { user } = useAuth();

  if (!pod || missing) {
    return (
      <div className={`container ${s.lost}`}>
        <h1>{pod ? `Pod ${formatPod(pod)} is empty` : 'This pass doesn’t exist'}</h1>
        <p>{pod ? user?.pod ? 'Nobody sleeps here right now.' : 'Nobody sleeps here right now. You could.' : user?.pod ? 'Check the link and try again.' : 'Check the link, or pick a pod of your own.'}</p>
        {user?.pod ? <ButtonLink to="/me">See my pass</ButtonLink> : <ButtonLink to={pod ? `/book?pod=${pod}` : '/book'}>{pod ? 'Take this pod' : 'Book a pod'}</ButtonLink>}
      </div>
    );
  }
  if (!pass) return <div className={`container ${s.lost}`}>{failed ? <p>We can’t reach the ship right now. Reload in a minute.</p> : <p>Loading</p>}</div>;

  const who = pass.name ?? 'Someone you know';
  const beside = pass.nextDoor.some((n) => n.state === 'free' && n.pod === pass.freePod);
  const own = user?.pod?.number === pass.pod;
  return (
    <div className={`container ${s.page}`}>
      <section className={s.top}>
        <div className={s.pass}>
          <BoardingPass data={{ ...pass, boardedAt: null, link: passLink(pass.pod) }} />
        </div>
        <div className={s.side}>
          <h1>{own ? 'What your friends see' : `${who} has a bed on this ship`}</h1>
          <p className={s.lead}>
            {own
              ? 'Anyone with your link gets this page, with a button to take the free pod beside you.'
              : user?.pod
              ? `You’re aboard too, in pod ${formatPod(user.pod.number)}.`
              : `The ARK-100K leaves for Kepler-452b when it’s full. ${beside ? 'The pod next door is free.' : 'There’s a free one close by.'}`}
          </p>
          <div className={s.actions}>
            {user?.pod ? (
              <ButtonLink to="/me">See my pass</ButtonLink>
            ) : pass.freePod ? (
              <ButtonLink to={`/book?pod=${pass.freePod}`}>Take pod {formatPod(pass.freePod)}</ButtonLink>
            ) : (
              <ButtonLink to="/book">Find a pod</ButtonLink>
            )}
            <ButtonLink to="/ship" variant="ghost">
              See the ship first
            </ButtonLink>
          </div>
          <div className={s.next}>
            <h2>Next door</h2>
            <PodRow pod={pass.pod} name={pass.name ?? 'Crew member'} nextDoor={pass.nextDoor} tint={tintOf(pass.department)} />
          </div>
          <p className={s.small}>
            Free, and it’s a story: <Link to="/">what is the ARK-100K?</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
