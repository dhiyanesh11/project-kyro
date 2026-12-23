import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { DEPARTMENTS, type AuthNext, type HoldInfo } from '@ark/shared';
import { EmailField } from '../../components/EmailField';
import { JobPicker } from '../../components/JobPicker';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Turnstile } from '../../components/Turnstile';
import { Alert, Button, Checkbox, Field } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useForm } from '../../lib/useForm';
import { posterUrl } from '../../pass/theme';
import s from '../Page.module.css';

/** Quick boarding: the ship finds a free pod by a window. Exact seats are picked on the 3D ship. */
export default function Join() {
  const { user, handleNext } = useAuth();
  const navigate = useNavigate();
  const [token, setToken] = useState<string>();
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]!.slug);
  const [terms, setTerms] = useState(false);
  const f = useForm({ username: '', email: '', password: '', dob: '' });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void f.submit(async () => {
      const { hold } = await api.post<{ hold: HoldInfo }>('/pods/hold', { spot: 'window' });
      const next = await api.post<AuthNext>('/auth/signup', {
        ...f.values,
        acceptTerms: terms,
        booking: { number: hold.number, department, showPublic: false },
        turnstileToken: token,
      });
      navigate(handleNext(next) === 'otp' ? '/verify' : '/me?new=1');
    });
  };

  if (user) return <Navigate to={user.pod ? '/me' : '/book'} replace />;

  return (
    <AuthLayout picture={posterUrl(department)}>
      <div className={s.authCard}>
        <h1>Come aboard</h1>
        <p>
          We’ll find you a free pod by a window. Want a certain seat? <Link to="/book">Choose it on the ship</Link>
        </p>
        <form onSubmit={onSubmit} noValidate>
          <div className={s.pickJob}>
            <JobPicker pictureBeside value={department} onChange={setDepartment} />
          </div>
          {f.formError && Object.keys(f.errors).length === 0 && <Alert>{f.formError}</Alert>}
          <Field label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} hint="3 to 20 letters, numbers, _ or ." {...f.bind('username')} />
          <EmailField bound={f.bind('email')} hint="One pod per email" onFix={(email) => f.setValues((v) => ({ ...v, email }))} />
          <Field label="Password" type="password" autoComplete="new-password" hint="8 characters or more. A long phrase is best." {...f.bind('password')} />
          <Field label="Date of birth" type="date" hint="For age rules only, not stored" {...f.bind('dob')} />
          <Checkbox
            label={
              <>
                I accept the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy notice</Link>
              </>
            }
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
          />
          {f.errors.acceptTerms && <Alert>{f.errors.acceptTerms}</Alert>}
          <Turnstile onToken={setToken} />
          <Button type="submit" wide disabled={f.busy}>
            {f.busy ? 'Sending code' : 'Send my code'}
          </Button>
        </form>
        <p className={s.authFoot}>
          <span>
            Have an account? <Link to="/login">Log in</Link>
          </span>
        </p>
      </div>
    </AuthLayout>
  );
}
