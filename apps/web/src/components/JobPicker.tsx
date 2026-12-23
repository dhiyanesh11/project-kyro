import { DEPARTMENTS } from '@ark/shared';
import { faceUrl, posterUrl, tintOf } from '../pass/theme';
import s from './JobPicker.module.css';

/** Like picking a character: eight faces, and the chosen one shown large. Arrow keys work because these are radio buttons. */
export function JobPicker({ value, onChange, pictureBeside }: { value: string; onChange: (slug: string) => void; /** The page already shows the poster next to the form on wide screens. */ pictureBeside?: boolean }) {
  const job = DEPARTMENTS.find((d) => d.slug === value) ?? DEPARTMENTS[0]!;
  return (
    <fieldset className={`${s.picker} ${pictureBeside ? s.beside : ''}`} style={{ '--tint': tintOf(job.slug) } as React.CSSProperties}>
      <legend className="visually-hidden">Your job on the ship</legend>
      <div className={s.chosen}>
        <img src={posterUrl(job.slug)} alt="" width={960} height={1200} />
        <div aria-live="polite">
          <strong>{job.name}</strong>
          <p>{job.blurb}</p>
        </div>
      </div>
      <div className={s.faces}>
        {DEPARTMENTS.map((d) => (
          <label key={d.slug} title={d.name}>
            <input type="radio" name="job" value={d.slug} checked={d.slug === job.slug} onChange={() => onChange(d.slug)} aria-label={d.name} />
            <img src={faceUrl(d.slug)} alt="" width={240} height={200} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
