import { useEffect, useRef, useState } from 'react';
import type { AuthNext } from '@ark/shared';
import { api, errorMessage } from '../lib/api';
import { OtpInput } from './OtpInput';
import { Alert } from './ui';
import s from '../pages/Page.module.css';

export type PendingCode = Extract<AuthNext, { next: 'otp' }>;

/** The emailed-code step, used for sign-up, new devices, password resets and booking. */
export function CodeStep({
  pending,
  code,
  onCode,
  onComplete,
  busy,
  onRestart,
  restartLabel,
}: {
  pending: PendingCode;
  code: string;
  onCode: (code: string) => void;
  /** Called once when the sixth digit goes in. */
  onComplete?: (code: string) => void;
  busy: boolean;
  onRestart?: () => void;
  restartLabel?: string;
}) {
  const [wait, setWait] = useState(60);
  const [testCode, setTestCode] = useState(pending.devCode);
  const [note, setNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const sent = useRef('');

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const change = (v: string) => {
    onCode(v);
    if (v.length === 6 && v !== sent.current) {
      sent.current = v;
      onComplete?.(v);
    }
  };

  const resend = async () => {
    setNote(null);
    try {
      const r = await api.post<{ devCode?: string }>('/auth/otp/resend', { challengeId: pending.challengeId });
      setTestCode(r?.devCode);
      sent.current = '';
      onCode('');
      setWait(60);
      setNote({ kind: 'ok', text: 'New code sent. The old one no longer works.' });
    } catch (err) {
      setNote({ kind: 'error', text: errorMessage(err) });
    }
  };

  return (
    <div>
      <p>
        We sent a 6-digit code to <strong>{pending.emailHint}</strong>. It works for 10 minutes. If you don’t see it, check spam.
      </p>
      {testCode && (
        <p className={s.testMode}>
          Local test mode, no mail server set up. Your code is <strong>{testCode}</strong>
        </p>
      )}
      {note && <Alert kind={note.kind}>{note.text}</Alert>}
      <OtpInput value={code} onChange={change} disabled={busy} />
      <div className={s.authFoot}>
        <button type="button" className={s.linkBtn} onClick={resend} disabled={wait > 0 || busy}>
          {wait > 0 ? `Send again in ${wait}s` : 'Send a new code'}
        </button>
        {onRestart && (
          <button type="button" className={s.linkBtn} onClick={onRestart}>
            {restartLabel ?? 'Start over'}
          </button>
        )}
      </div>
    </div>
  );
}
