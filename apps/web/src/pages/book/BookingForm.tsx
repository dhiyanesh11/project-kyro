import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { DEPARTMENTS, type AuthNext, type MeUser, formatPod } from '@ark/shared';
import { CodeStep, type PendingCode } from '../../components/CodeStep';
import { EmailField } from '../../components/EmailField';
import { JobPicker } from '../../components/JobPicker';
import { Turnstile } from '../../components/Turnstile';
import { Alert, Button, Checkbox, Field } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useForm } from '../../lib/useForm';
import s from './Book.module.css';

export type FormStep = 'job' | 'details' | 'code';

/**
 * What it takes to book a held pod, one short screen at a time:
 *  - everyone: a job
 *  - new passengers: their details, then the emailed code
 *  - passengers who already have a pod: just confirm the move
 * Names start hidden; the switch for that sits next to the boarding pass.
 */
export function BookingForm({ pod, user, job, onBooked, onStep }: { pod: number; user: MeUser | null; job: string | null; onBooked: (u: MeUser) => void; onStep: (s: FormStep) => void }) {
  const { handleNext } = useAuth();
  const [department, setDepartment] = useState<string>(DEPARTMENTS.some((d) => d.slug === job) ? job! : DEPARTMENTS[0]!.slug);
  const [terms, setTerms] = useState(false);
  const [token, setToken] = useState<string>();
  const [step, setStep] = useState<FormStep>('job');
  const [pending, setPending] = useState<PendingCode | null>(null);
  const [code, setCode] = useState('');
  const f = useForm({ username: '', email: '', password: '', dob: '' });

  useEffect(() => onStep(step), [step, onStep]);

  if (user?.pod) {
    return (
      <div className={s.book}>
        <p>
          You’re in pod <b>{formatPod(user.pod.number)}</b> now. When you move, someone else can take it.
        </p>
        {f.formError && <Alert>{f.formError}</Alert>}
        <Button wide disabled={f.busy} onClick={() => f.submit(async () => onBooked(await api.post<MeUser>('/pods/move', { number: pod })))}>
          Move to pod {formatPod(pod)}
        </Button>
      </div>
    );
  }

  if (step === 'job') {
    return (
      <form
        className={s.book}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (user) void f.submit(async () => onBooked(await api.post<MeUser>('/pods/claim', { number: pod, department, showPublic: false })));
          else setStep('details');
        }}
      >
        <h2>What will you do on board?</h2>
        <JobPicker value={department} onChange={setDepartment} />
        {f.formError && <Alert>{f.formError}</Alert>}
        <Button type="submit" wide disabled={f.busy}>
          {!user ? 'Next' : f.busy ? 'Booking' : `Book pod ${formatPod(pod)}`}
        </Button>
      </form>
    );
  }

  if (step === 'code' && pending) {
    const confirm = (value: string) =>
      void f.submit(async () => {
        const next = await api.post<AuthNext>('/auth/otp/verify', { challengeId: pending.challengeId, code: value });
        handleNext(next);
        if (next.next === 'session') onBooked(next.user);
      });
    return (
      <form
        className={s.book}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          confirm(code);
        }}
      >
        <h2>Check your email</h2>
        {f.formError && <Alert>{f.formError}</Alert>}
        <CodeStep
          pending={pending}
          code={code}
          onCode={setCode}
          onComplete={confirm}
          busy={f.busy}
          restartLabel="Use another email"
          onRestart={() => {
            setCode('');
            setStep('details');
          }}
        />
        <Button type="submit" wide disabled={f.busy || code.length !== 6}>
          {f.busy ? 'Checking' : 'Confirm and board'}
        </Button>
      </form>
    );
  }

  return (
    <form
      className={s.book}
      noValidate
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void f.submit(async () => {
          const next = await api.post<AuthNext>('/auth/signup', {
            ...f.values,
            acceptTerms: terms,
            booking: { number: pod, department, showPublic: false },
            turnstileToken: token,
          });
          if (next.next === 'otp') {
            handleNext(next);
            setPending(next);
            setStep('code');
          } else onBooked(next.user);
        });
      }}
    >
      <div className={s.headline}>
        <h2>Who’s boarding?</h2>
        <Link to="/login" state={{ from: `/book?pod=${pod}` }}>
          I have an account
        </Link>
      </div>
      <div className={s.fields}>
        <Field label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} {...f.bind('username')} />
        <EmailField bound={f.bind('email')} onFix={(email) => f.setValues((v) => ({ ...v, email }))} />
        <Field label="Password" type="password" autoComplete="new-password" hint="8 characters or more" {...f.bind('password')} />
        <Field label="Date of birth" type="date" hint="For age rules only, not stored" {...f.bind('dob')} />
      </div>
      <Checkbox
        label={
          <>
            I accept the <Link to="/terms" target="_blank">terms</Link> and <Link to="/privacy" target="_blank">privacy notice</Link>
          </>
        }
        checked={terms}
        onChange={(e) => setTerms(e.target.checked)}
      />
      {f.errors.acceptTerms && <p className={s.error}>{f.errors.acceptTerms}</p>}
      <Turnstile onToken={setToken} />
      {f.formError && Object.keys(f.errors).length === 0 && <Alert>{f.formError}</Alert>}
      <Button type="submit" wide disabled={f.busy}>
        {f.busy ? 'Booking' : 'Send my code'}
      </Button>
      <button type="button" className={s.back} onClick={() => setStep('job')}>
        Back to jobs
      </button>
    </form>
  );
}
