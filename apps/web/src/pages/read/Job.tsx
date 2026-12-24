import { useParams } from 'react-router-dom';
import { DEPARTMENTS } from '@ark/shared';
import { compartment, thumbUrl } from '../../compartments';
import { Article, Onward } from '../../components/Article';
import a from '../../components/Article.module.css';
import { ButtonLink } from '../../components/ui';
import { JOB_ROOM } from '../../content/jobRooms';
import { JOB_TEXT } from '../../content/jobs';
import { useAuth } from '../../lib/auth';
import { posterSmallUrl, posterUrl } from '../../pass/theme';
import { NotFound } from '../Legal';

/** One page per job: /crew/:slug. */
export default function Job() {
  const { slug } = useParams();
  const { user } = useAuth();
  const at = DEPARTMENTS.findIndex((d) => d.slug === slug);
  const job = DEPARTMENTS[at];
  const text = job && JOB_TEXT[job.slug];
  if (!job || !text) return <NotFound />;
  const room = compartment(JOB_ROOM[job.slug]);
  const others = [1, 2].map((n) => DEPARTMENTS[(at + n) % DEPARTMENTS.length]!);
  return (
    <>
      <Article title={job.name} written={text} picture={<img src={posterUrl(job.slug)} alt={`${job.name} on the ARK-100K, with a crew member at work`} width={960} height={1200} />}>
        <h2>What you get here</h2>
        <p>Your job is printed on your boarding pass, in its own colour, and the crew page counts you with everyone else who chose it. You pick it when you book, and it stays yours.</p>
        <div className={a.actions}>
          {user?.pod ? <ButtonLink to="/me">My boarding pass</ButtonLink> : <ButtonLink to={`/book?job=${job.slug}`}>Book with this job</ButtonLink>}
          {room && (
            <ButtonLink to={`/ship/rooms/${room.slug}`} variant="ghost">
              See the {room.title.toLowerCase()}
            </ButtonLink>
          )}
        </div>
      </Article>
      <Onward
        title="Read on"
        links={[
          ...(room ? [{ to: `/ship/rooms/${room.slug}`, name: room.title, note: room.subtitle, picture: thumbUrl(room.slug) }] : []),
          ...others.map((d) => ({ to: `/crew/${d.slug}`, name: d.name, note: d.blurb, picture: posterSmallUrl(d.slug) })),
          { to: '/crew', name: 'All eight jobs', note: 'And who boarded last' },
        ]}
      />
    </>
  );
}
