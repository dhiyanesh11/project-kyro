import { suggestEmail } from '../lib/emailTypo';
import { Field } from './ui';
import s from '../pages/Page.module.css';

interface Bound {
  name: string;
  value: string;
  error?: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
}

/** Email input that catches the usual typos before a code is sent into the void. */
export function EmailField({ bound, hint, onFix }: { bound: Bound; hint?: string; onFix: (email: string) => void }) {
  const better = suggestEmail(bound.value);
  return (
    <div>
      <Field label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" hint={hint} {...bound} />
      {better && (
        <p className={s.suggest}>
          Did you mean{' '}
          <button type="button" className={s.linkBtn} onClick={() => onFix(better)}>
            {better}
          </button>
          ?
        </p>
      )}
    </div>
  );
}
