import { Suspense, type ComponentType, type ReactNode } from 'react';
import { useMounted } from '../lib/useMounted';
import { ButtonLink } from './ui';
import ship from '../pages/ship/Ship.module.css';
import s from './StageShell.module.css';

/** A 3D page before its 3D part has arrived: the picture, what this is, and the way on. This is also what a visitor without JavaScript gets. */
export function StageShell({ picture, title, text, to, action, stage: Stage, children }: { picture: string; title: string; text: string; to: string; action: string; stage: ComponentType; children?: ReactNode }) {
  const shell = (
    <main className={ship.stage}>
      <img className={s.picture} src={picture} alt="" />
      <div className={s.words}>
        <h1>{title}</h1>
        <p>{text}</p>
        {children}
        <ButtonLink to={to}>{action}</ButtonLink>
      </div>
    </main>
  );
  if (!useMounted()) return shell;
  return (
    <Suspense fallback={shell}>
      <Stage />
    </Suspense>
  );
}
