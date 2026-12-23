import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { AuthNext } from '@ark/shared';
import { Turnstile } from '../../components/Turnstile';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, Button, Field } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useForm } from '../../lib/useForm';
import s from '../Page.module.css';

export default function Login() {
  const { handleNext } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/me';
  const [token, setToken] = useState<string>();
  const f = useForm({ identifier: '', password: '' });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void f.submit(async () => {
      const next = await api.post<AuthNext>('/auth/login', { ...f.values, turnstileToken: token });
      navigate(handleNext(next) === 'otp' ? '/verify' : from, { state: { from } });
    });
  };

  return (
    <AuthLayout>
      <div className={s.authCard}>
        <h1>Log in</h1>
        <p>On a new device we email you a code first.</p>
        {f.formError && <Alert>{f.formError}</Alert>}
        <form onSubmit={onSubmit} noValidate>
          <Field label="Username or email" autoComplete="username" autoCapitalize="none" spellCheck={false} required {...f.bind('identifier')} />
          <Field label="Password" type="password" autoComplete="current-password" required {...f.bind('password')} />
          <Turnstile onToken={setToken} />
          <Button type="submit" wide disabled={f.busy}>
            {f.busy ? 'Checking' : 'Log in'}
          </Button>
        </form>
        <div className={s.authFoot}>
          <Link to="/forgot">Forgot password?</Link>
          <span>
            New here? <Link to="/join">Sign up</Link>
          </span>
        </div>
      </div>
    </AuthLayout>
  );
}
