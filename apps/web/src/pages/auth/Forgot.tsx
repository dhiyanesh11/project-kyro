import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { AuthNext } from '@ark/shared';
import { Turnstile } from '../../components/Turnstile';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Alert, Button, Field } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useForm } from '../../lib/useForm';
import s from '../Page.module.css';

export default function Forgot() {
  const { handleNext } = useAuth();
  const navigate = useNavigate();
  const [token, setToken] = useState<string>();
  const f = useForm({ email: '' });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void f.submit(async () => {
      const next = await api.post<AuthNext>('/auth/password/forgot', { email: f.values.email, turnstileToken: token });
      handleNext(next);
      navigate('/verify');
    });
  };

  return (
    <AuthLayout>
      <div className={s.authCard}>
        <h1>Forgot password</h1>
        <p>If an account uses this email, we’ll send a code to reset the password.</p>
        {f.formError && Object.keys(f.errors).length === 0 && <Alert>{f.formError}</Alert>}
        <form onSubmit={onSubmit} noValidate>
          <Field label="Email" type="email" autoComplete="email" required {...f.bind('email')} />
          <Turnstile onToken={setToken} />
          <Button type="submit" variant="cyan" wide disabled={f.busy}>
            {f.busy ? 'Sending' : 'Send code'}
          </Button>
        </form>
        <div className={s.authFoot}>
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    </AuthLayout>
  );
}
