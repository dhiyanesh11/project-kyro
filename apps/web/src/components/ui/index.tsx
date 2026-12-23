import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import s from './ui.module.css';

type Variant = 'gold' | 'cyan' | 'ghost' | 'danger';
interface Look {
  variant?: Variant;
  size?: 'normal' | 'small';
  wide?: boolean;
}

const cls = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const look = ({ variant = 'gold', size = 'normal', wide }: Look) =>
  cls(s.btn, variant !== 'gold' && s[variant], size === 'small' && s.small, wide && s.wide);

export function Button({ variant, size, wide, className, ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cls(look({ variant, size, wide }), className)} {...rest} />;
}

export function ButtonLink({ variant, size, wide, className, ...rest }: Look & LinkProps) {
  return <Link className={cls(look({ variant, size, wide }), className)} {...rest} />;
}

export function Panel({ tone, className, children }: { tone?: 'gold' | 'red'; className?: string; children: ReactNode }) {
  return <div className={cls(s.panel, tone === 'gold' && s.panelGold, tone === 'red' && s.panelRed, className)}>{children}</div>;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  hint?: string;
}

export function Field({ label, name, error, hint, type, ...input }: FieldProps) {
  const [shown, setShown] = useState(false);
  const id = `f-${name}`;
  const described = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      <span className={s.control}>
        <input id={id} name={name} type={shown ? 'text' : type} className={s.input} aria-invalid={!!error} aria-describedby={described} {...input} />
        {type === 'password' && (
          <button type="button" className={s.reveal} onClick={() => setShown((v) => !v)} aria-label={shown ? 'Hide password' : 'Show password'}>
            {shown ? 'Hide' : 'Show'}
          </button>
        )}
      </span>
      {error ? (
        <span id={`${id}-err`} className={s.error} role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className={s.hint}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'ok'; children: ReactNode }) {
  return (
    <div className={cls(s.alert, kind === 'ok' && s.ok)} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Checkbox({ label, ...input }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={s.check}>
      <input type="checkbox" {...input} />
      <span>{label}</span>
    </label>
  );
}

export function Switch({ label, note, checked, disabled, onChange }: { label: string; note?: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={s.switch} disabled={disabled} onClick={() => onChange(!checked)}>
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <i aria-hidden />
    </button>
  );
}

export function Pill({ children, live }: { children: ReactNode; live?: boolean }) {
  return (
    <span className={s.pill}>
      {live && <span className={s.dot} aria-hidden />}
      {children}
    </span>
  );
}

export function BigNumber({ children }: { children: ReactNode }) {
  return <span className={s.bigNumber}>{children}</span>;
}
