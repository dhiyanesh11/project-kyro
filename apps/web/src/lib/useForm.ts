import { useCallback, useState, type ChangeEvent } from 'react';
import { errorMessage, fieldErrors } from './api';

/** Minimal controlled-form helper: values, field errors, a submit wrapper with busy state. */
export function useForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const bind = useCallback(
    (name: keyof T & string) => ({
      name,
      value: values[name],
      error: errors[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
    }),
    [values, errors],
  );

  const submit = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      await action();
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, []);

  return { values, setValues, bind, submit, busy, errors, formError, setFormError };
}
