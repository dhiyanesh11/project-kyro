import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useProgress } from '@react-three/drei';
import s from '../pages/ship/Ship.module.css';
import { HudPill } from './HudPill';

export function Loader({ label }: { label: string }) {
  const { progress, active } = useProgress();
  if (!active) return null;
  return (
    <div className={s.loading} role="status">
      <span>{label}</span>
      <div className={s.bar}>
        <i style={{ width: `${Math.max(4, progress)}%` }} />
      </div>
    </div>
  );
}

/** One slim bar over every 3D view: where back goes, what this is, picture quality. */
export function TopBar({ back, backLabel, quality, onQuality, children }: { back: string; backLabel: string; quality: string; onQuality: () => void; children?: ReactNode }) {
  return (
    <header className={s.top}>
      <Link to={back} className={s.back}>
        <svg viewBox="0 0 10 16" aria-hidden>
          <path d="M8 2 2 8l6 6" />
        </svg>
        {backLabel}
      </Link>
      {children}
      <span className={s.status}>
        <HudPill />
      </span>
      <button className={s.quality} aria-pressed={quality === 'high'} onClick={onQuality} title="Picture quality">
        {quality === 'high' ? 'HD' : 'Lite'}
      </button>
    </header>
  );
}
