import type { ReactNode } from 'react';
import { art } from '../../lib/art';
import s from './AuthLayout.module.css';

/** Log in, sign up, codes: the form beside a picture on wide screens, the form alone on phones. */
export function AuthLayout({ picture = art('/ship/hero_tall.webp'), children }: { picture?: string; children: ReactNode }) {
  return (
    <div className={s.split}>
      <picture className={s.ship}>
        <source media="(min-width: 900px)" srcSet={picture} />
        <img src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" alt="" />
      </picture>
      <div className={s.form}>{children}</div>
    </div>
  );
}
