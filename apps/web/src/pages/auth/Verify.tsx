import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { AuthNext } from '@ark/shared';
import { CodeStep, type PendingCode } from '../../components/CodeStep';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, Button, Field } from '../../components/ui';
import { api } from '../../lib/api';
import { PENDING_OTP_KEY, useAuth } from '../../lib/auth';
import { useForm } from '../../lib/useForm';
import s from '../Page.module.css';

const TITLES: Record<PendingCode['purpose'], string> = {
  verify_email: 'Confirm your email',
  new_device: 'Confirm it’s you',
  reset: 'Set a new password',
};

function readPending(): PendingCode | null {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_OTP_KEY) ?? 'null') as PendingCode | null;
  } catch {
    return null;
  }
}

export default function Verify() {
  const { handleNext } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/me';
  const [pending] = useState(readPending);
  const [code, setCode] = useState('');
  const f = useForm({ password: '' });

  if (!pending) return <Navigate to="/login" replace />;
  const isReset = pending.purpose === 'reset';

  const verify = (value: string) =>
    void f.submit(async () => {
      const body = { challengeId: pending.challengeId, code: value, ...(isReset ? { password: f.values.password } : {}) };
      const next = await api.post<AuthNext>(isReset ? '/auth/password/reset' : '/auth/otp/verify', body);
      handleNext(next);
      navigate(pending.purpose === 'verify_email' ? '/me?new=1' : from, { replace: true });
    });

  return (
    <AuthLayout>
      <div className={s.authCard}>
        <h1>{TITLES[pending.purpose]}</h1>
        {f.formError && <Alert>{f.formError}</Alert>}
        <form
          noValidate
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            verify(code);
          }}
        >
          <CodeStep pending={pending} code={code} onCode={setCode} onComplete={isReset ? undefined : verify} busy={f.busy} onRestart={() => navigate('/login')} />
          {isReset && <Field label="New password" type="password" autoComplete="new-password" hint="8 characters or more" required {...f.bind('password')} />}
          <Button type="submit" wide disabled={f.busy || code.length !== 6 || (isReset && f.values.password.length < 8)}>
            {f.busy ? 'Checking' : isReset ? 'Save new password' : 'Confirm'}
          </Button>
        </form>
        {pending.purpose === 'new_device' && <p className={s.fine}>This browser is new to us. Once confirmed, it stays signed in.</p>}
      </div>
    </AuthLayout>
  );
}
